import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { getDirectDatabaseUrl, withTransaction } from "../src/lib/db";

export function splitSqlStatements(sql: string): string[] {
  const statements: string[] = [];
  let buffer = "";
  let quote: "'" | '"' | null = null;
  let lineComment = false;
  let blockComment = false;

  for (let i = 0; i < sql.length; i += 1) {
    const char = sql[i];
    const next = sql[i + 1];

    if (lineComment) {
      buffer += char;
      if (char === "\n") lineComment = false;
      continue;
    }
    if (blockComment) {
      buffer += char;
      if (char === "*" && next === "/") {
        buffer += "/";
        i += 1;
        blockComment = false;
      }
      continue;
    }
    if (quote) {
      buffer += char;
      if (char === quote) {
        if (next === quote) {
          buffer += next;
          i += 1;
        } else {
          quote = null;
        }
      }
      continue;
    }
    if (char === "-" && next === "-") {
      buffer += "--";
      i += 1;
      lineComment = true;
      continue;
    }
    if (char === "/" && next === "*") {
      buffer += "/*";
      i += 1;
      blockComment = true;
      continue;
    }
    if (char === "'" || char === '"') {
      quote = char;
      buffer += char;
      continue;
    }
    if (char === ";") {
      const statement = buffer.trim();
      if (statement) statements.push(statement);
      buffer = "";
      continue;
    }
    buffer += char;
  }
  const tail = buffer.trim();
  if (tail) statements.push(tail);
  return statements;
}

async function main() {
  const dir = path.resolve(process.cwd(), "migrations");
  const files = (await readdir(dir))
    .filter((file) => file.endsWith(".sql"))
    .sort();

  await withTransaction(async (client) => {
    await client.query(
      `CREATE TABLE IF NOT EXISTS schema_migrations (
        filename TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )`,
    );
    const applied = await client.query<{ filename: string }>(
      "SELECT filename FROM schema_migrations",
    );
    const done = new Set(applied.rows.map((row) => row.filename));

    for (const filename of files) {
      if (done.has(filename)) continue;
      const content = await readFile(path.join(dir, filename), "utf8");
      for (const statement of splitSqlStatements(content)) {
        await client.query(statement);
      }
      await client.query("INSERT INTO schema_migrations (filename) VALUES ($1)", [filename]);
      console.log(`Migrasi diterapkan: ${filename}`);
    }
  }, getDirectDatabaseUrl());

  console.log("Migrasi selesai.");
}

main().catch((error) => {
  console.error("Migrasi gagal:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
