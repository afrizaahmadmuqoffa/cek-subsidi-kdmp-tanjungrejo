import { createHash } from "node:crypto";
import { queryRows, withTransaction } from "@/lib/db";

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;

export function loginRateKey(ip: string, username: string): string {
  return createHash("sha256").update(`${ip}:${username.toLowerCase()}`).digest("hex");
}

export function clientIpFromRequest(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

export async function checkLoginRateLimit(
  key: string,
  now: Date = new Date(),
): Promise<{ allowed: boolean; minutesLeft: number }> {
  const rows = await queryRows<{ failed_count: number; window_started_at: Date; locked_until: Date | null }>(
    "SELECT failed_count, window_started_at, locked_until FROM login_rate_limits WHERE rate_key = $1",
    [key],
  );
  const row = rows[0];
  if (!row) return { allowed: true, minutesLeft: 0 };
  const lockedUntil = row.locked_until ? new Date(row.locked_until) : null;
  if (lockedUntil && lockedUntil.getTime() > now.getTime()) {
    return {
      allowed: false,
      minutesLeft: Math.max(1, Math.ceil((lockedUntil.getTime() - now.getTime()) / 60_000)),
    };
  }
  return { allowed: true, minutesLeft: 0 };
}

export async function recordLoginFailure(
  key: string,
  now: Date = new Date(),
): Promise<{ locked: boolean; minutesLeft: number }> {
  return withTransaction(async (client) => {
    await client.query(
      `INSERT INTO login_rate_limits (rate_key, failed_count, window_started_at, updated_at)
       VALUES ($1, 0, $2, $2)
       ON CONFLICT (rate_key) DO NOTHING`,
      [key, now],
    );
    const locked = await client.query<{
      failed_count: number;
      window_started_at: Date;
      locked_until: Date | null;
    }>("SELECT failed_count, window_started_at, locked_until FROM login_rate_limits WHERE rate_key = $1 FOR UPDATE", [key]);
    const row = locked.rows[0];
    const lockedUntil = row.locked_until ? new Date(row.locked_until) : null;
    if (lockedUntil && lockedUntil.getTime() > now.getTime()) {
      return {
        locked: true,
        minutesLeft: Math.max(1, Math.ceil((lockedUntil.getTime() - now.getTime()) / 60_000)),
      };
    }
    const inWindow = now.getTime() - new Date(row.window_started_at).getTime() <= WINDOW_MS;
    const count = inWindow ? row.failed_count + 1 : 1;
    const windowStart = inWindow ? row.window_started_at : now;
    const nextLock = count >= MAX_ATTEMPTS ? new Date(now.getTime() + WINDOW_MS) : null;
    await client.query(
      `UPDATE login_rate_limits
       SET failed_count = $2, window_started_at = $3, locked_until = $4, updated_at = $5
       WHERE rate_key = $1`,
      [key, count, windowStart, nextLock, now],
    );
    return {
      locked: nextLock !== null,
      minutesLeft: nextLock ? 15 : 0,
    };
  });
}

export async function clearLoginFailures(key: string): Promise<void> {
  await queryRows("DELETE FROM login_rate_limits WHERE rate_key = $1", [key]);
}
