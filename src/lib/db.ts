import {
  neonConfig,
  Pool,
  type PoolClient,
  type QueryResultRow,
} from "@neondatabase/serverless";
import ws from "ws";

neonConfig.webSocketConstructor =
  typeof WebSocket !== "undefined" ? WebSocket : (ws as unknown as typeof WebSocket);

export type DbClient = PoolClient;

function normalizeDbError(error: unknown): Error {
  if (error instanceof Error && error.message) return error;
  return new Error("Koneksi database terputus (WebSocket)", { cause: error });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function getDatabaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL belum diisi.");
  return url;
}

export function getDirectDatabaseUrl(): string {
  return process.env.DIRECT_DATABASE_URL || getDatabaseUrl();
}

export async function withDb<T>(
  fn: (client: DbClient) => Promise<T>,
  connectionString: string = getDatabaseUrl(),
): Promise<T> {
  const pool = new Pool({ connectionString });
  pool.on("error", (error: unknown) => {
    console.error("[db] error pool:", normalizeDbError(error).message);
  });
  let client: DbClient | null = null;
  try {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        client = await pool.connect();
        break;
      } catch (error) {
        const normalized = normalizeDbError(error);
        console.error(`[db] koneksi gagal (${attempt + 1}/3):`, normalized.message);
        if (attempt === 2) throw normalized;
        await sleep(250 * 2 ** attempt);
      }
    }
    if (!client) throw new Error("Koneksi database tidak tersedia.");
    return await fn(client);
  } catch (error) {
    throw normalizeDbError(error);
  } finally {
    client?.release();
    await pool.end();
  }
}

export async function withTransaction<T>(
  fn: (client: DbClient) => Promise<T>,
  connectionString: string = getDatabaseUrl(),
): Promise<T> {
  return withDb(async (client) => {
    await client.query("BEGIN");
    try {
      const result = await fn(client);
      await client.query("COMMIT");
      return result;
    } catch (error) {
      try {
        await client.query("ROLLBACK");
      } catch {
        // abaikan rollback gagal agar error asli tetap muncul
      }
      throw error;
    }
  }, connectionString);
}

export async function queryRows<T extends QueryResultRow>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  const result = await withDb((client) => client.query<T>(text, params as never));
  return result.rows;
}

export function toIso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  return String(value);
}
