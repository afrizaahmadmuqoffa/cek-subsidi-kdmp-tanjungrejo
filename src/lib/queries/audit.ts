import { withTransaction } from "@/lib/db";
import { auditCategory, type AuditCategory } from "@/lib/labels";
import {
  isUuid,
  mapAuditLog,
  paginationFor,
  type AuditLogRow,
} from "@/lib/queries/shared";
import type { AuditAction, AuditLog } from "@/lib/types";
import { parseDateParam, parseWibDateEndExclusive } from "@/lib/wib";

export interface AuditLogListItem extends AuditLog {
  actor_name: string;
  actor_username: string;
}

export interface AuditLogList {
  rows: AuditLogListItem[];
  total: number;
  totalAll: number;
  page: number;
  pageCount: number;
}

const ALL_ACTIONS = [
  "VOID_TRANSACTION",
  "CREATE_PRODUCT",
  "UPDATE_PRODUCT",
  "UPDATE_PRODUCT_QUOTA",
  "ACTIVATE_PRODUCT",
  "DEACTIVATE_PRODUCT",
  "UPDATE_CITIZEN_NAME",
  "CREATE_USER",
  "UPDATE_USER",
  "RESET_PASSWORD",
  "ACTIVATE_USER",
  "DEACTIVATE_USER",
] as const satisfies readonly AuditAction[];

export async function listAuditLogs(options: {
  category?: "ALL" | AuditCategory;
  actorId?: string;
  start?: string;
  end?: string;
  page?: number;
}): Promise<AuditLogList> {
  const { limit, offset } = paginationFor(options.page ?? 1);
  const start = options.start ? parseDateParam(options.start) : null;
  const end = options.end ? parseWibDateEndExclusive(options.end) : null;
  if ((options.start && !start) || (options.end && !end)) {
    return { rows: [], total: 0, totalAll: 0, page: 1, pageCount: 1 };
  }
  if (options.actorId && !isUuid(options.actorId)) {
    return { rows: [], total: 0, totalAll: 0, page: 1, pageCount: 1 };
  }

  const conditions: string[] = [];
  const params: unknown[] = [];
  const add = (sql: string, value: unknown) => {
    params.push(value);
    conditions.push(sql.replaceAll("$?", `$${params.length}`));
  };
  if (options.category && options.category !== "ALL") {
    const actions = ALL_ACTIONS.filter((action) => auditCategory(action) === options.category);
    add("l.action = ANY($?::varchar[])", actions);
  }
  if (options.actorId) add("l.actor_id = $?", options.actorId);
  if (start) add("l.created_at >= $?", start);
  if (end) add("l.created_at < $?", end);
  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const from = `FROM audit_logs l JOIN users u ON u.id = l.actor_id ${where}`;

  const result = await withTransaction(async (client) => {
    const count = await client.query<{ total: number }>(`SELECT COUNT(*)::int AS total ${from}`, params);
    const all = await client.query<{ total: number }>("SELECT COUNT(*)::int AS total FROM audit_logs");
    const rows = await client.query<AuditLogRow & { actor_name: string; actor_username: string }>(
      `SELECT l.*, u.full_name AS actor_name, u.username AS actor_username
       ${from}
       ORDER BY l.created_at DESC, l.id DESC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset],
    );
    return {
      total: Number(count.rows[0]?.total ?? 0),
      totalAll: Number(all.rows[0]?.total ?? 0),
      rows: rows.rows.map((row) => ({
        ...mapAuditLog(row),
        actor_name: row.actor_name,
        actor_username: row.actor_username,
      })),
    };
  });
  return {
    ...result,
    page: Math.max(1, options.page ?? 1),
    pageCount: Math.max(1, Math.ceil(result.total / limit)),
  };
}
