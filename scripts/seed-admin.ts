import bcrypt from "bcryptjs";
import { getDirectDatabaseUrl, withTransaction } from "../src/lib/db";
import { passwordField, usernameField } from "../src/lib/validators";

async function main() {
  const username = usernameField.safeParse(process.env.SEED_ADMIN_USERNAME ?? "");
  const fullName = process.env.SEED_ADMIN_NAME?.trim() ?? "";
  const password = passwordField.safeParse(process.env.SEED_ADMIN_PASSWORD ?? "");

  if (!username.success || fullName.length < 2 || fullName.length > 100 || !password.success) {
    throw new Error(
      "SEED_ADMIN_USERNAME, SEED_ADMIN_NAME (2-100), dan SEED_ADMIN_PASSWORD (min 8) wajib valid.",
    );
  }

  const passwordHash = await bcrypt.hash(password.data, 10);

  await withTransaction(async (client) => {
    const existing = await client.query("SELECT id FROM users WHERE LOWER(username) = $1", [
      username.data,
    ]);
    if (existing.rowCount && existing.rowCount > 0) {
      console.log(`Admin @${username.data} sudah ada; tidak diubah.`);
      return;
    }
    await client.query(
      `INSERT INTO users (full_name, username, password_hash, role, is_active)
       VALUES ($1, $2, $3, 'ADMIN', TRUE)`,
      [fullName, username.data, passwordHash],
    );
    console.log(`Admin @${username.data} berhasil dibuat.`);
  }, getDirectDatabaseUrl());
}

main().catch((error) => {
  console.error("Seed admin gagal:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
