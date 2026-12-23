import { firstIssue, type ActionResult } from "@/lib/action-result";
import { withTransaction } from "@/lib/db";
import { stripNik } from "@/lib/nik";
import {
  mapCitizen,
  paginationFor,
  toIso,
  type CitizenRow,
} from "@/lib/queries/shared";
import type { Citizen, SessionUser } from "@/lib/types";
import { citizenNameSchema } from "@/lib/validators";

export interface CitizenListItem extends Citizen {
  total_transactions: number;
  active_transactions: number;
  last_transaction_at: string | null;
}

export interface CitizenList {
  rows: CitizenListItem[];
  total: number;
  totalAll: number;
  page: number;
  pageCount: number;
}

interface CitizenListRow extends CitizenRow {
  total_transactions: number;
  active_transactions: number;
  last_transaction_at: Date | string | null;
}

export async function listCitizens(options: {
  search?: string;
  page?: number;
}): Promise<CitizenList> {
  const { limit, offset } = paginationFor(options.page ?? 1);
  const search = (options.search ?? "").trim();
  const digits = stripNik(search);
  const params: unknown[] = [];
  const where: string[] = [];
  if (search) {
    params.push(`%${search.toLowerCase()}%`);
    where.push(`LOWER(c.full_name) LIKE $${params.length}`);
    if (digits) {
      params.push(`%${digits}%`);
      where.push(`c.nik LIKE $${params.length}`);
    }
  }
  const whereSql = where.length ? `WHERE ${where.join(" OR ")}` : "";
  const statsJoin = `LEFT JOIN (
    SELECT citizen_nik,
           COUNT(*)::int AS total_transactions,
           COUNT(*) FILTER (WHERE status = 'ACTIVE')::int AS active_transactions,
           MAX(created_at) AS last_transaction_at
    FROM transactions GROUP BY citizen_nik
  ) tx ON tx.citizen_nik = c.nik`;

  const rows = await withTransaction(async (client) => {
    const count = await client.query<{ total: number }>(
      `SELECT COUNT(*)::int AS total FROM citizens c ${whereSql}`,
      params,
    );
    const all = await client.query<{ total: number }>("SELECT COUNT(*)::int AS total FROM citizens");
    const list = await client.query<CitizenListRow>(
      `SELECT c.*,
              COALESCE(tx.total_transactions, 0)::int AS total_transactions,
              COALESCE(tx.active_transactions, 0)::int AS active_transactions,
              tx.last_transaction_at
       FROM citizens c ${statsJoin} ${whereSql}
       ORDER BY tx.last_transaction_at DESC NULLS LAST, c.full_name ASC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset],
    );
    return {
      total: Number(count.rows[0]?.total ?? 0),
      totalAll: Number(all.rows[0]?.total ?? 0),
      rows: list.rows.map((row) => ({
        ...mapCitizen(row),
        total_transactions: Number(row.total_transactions),
        active_transactions: Number(row.active_transactions),
        last_transaction_at: row.last_transaction_at ? toIso(row.last_transaction_at) : null,
      })),
    };
  });
  return {
    ...rows,
    page: Math.max(1, options.page ?? 1),
    pageCount: Math.max(1, Math.ceil(rows.total / limit)),
  };
}

export async function updateCitizenName(
  actor: SessionUser,
  nik: string,
  fullName: string,
): Promise<ActionResult<Citizen>> {
  const parsed = citizenNameSchema.safeParse(fullName);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Nama lengkap tidak valid.",
      fieldErrors: firstIssue(parsed.error),
    };
  }
  const updated = await withTransaction(async (client) => {
    const existing = await client.query<CitizenRow>(
      "SELECT * FROM citizens WHERE nik = $1 FOR UPDATE",
      [nik],
    );
    const old = existing.rows[0];
    if (!old) return null;
    const result = await client.query<CitizenRow>(
      "UPDATE citizens SET full_name = $2, updated_at = NOW() WHERE nik = $1 RETURNING *",
      [nik, parsed.data],
    );
    await client.query(
      `INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, metadata)
       VALUES ($1, 'UPDATE_CITIZEN_NAME', 'citizen', $2, $3::jsonb)`,
      [actor.id, nik, JSON.stringify({ old_name: old.full_name, new_name: parsed.data })],
    );
    return mapCitizen(result.rows[0]);
  });
  if (!updated) return { ok: false, error: "Warga tidak ditemukan." };
  return { ok: true, data: updated };
}
