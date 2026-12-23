import type { DbClient } from "@/lib/db";
import { queryRows, withTransaction } from "@/lib/db";
import { firstIssue, type ActionResult } from "@/lib/action-result";
import { maskNik } from "@/lib/nik";
import { buildQuotaInfos } from "@/lib/queries/quota";
import {
  dbNow,
  isUuid,
  mapCitizen,
  mapProduct,
  mapTransaction,
  mapTransactionItem,
  paginationFor,
  type CitizenRow,
  type ProductRow,
  type TransactionItemRow,
  type TransactionRow,
} from "@/lib/queries/shared";
import { canVoidTransaction } from "@/lib/rules";
import type { Citizen, SessionUser, Transaction, TransactionItem } from "@/lib/types";
import { citizenNameSchema, transactionInputSchema, voidReasonSchema } from "@/lib/validators";
import { getPeriodBounds, parseDateParam, parseWibDateEndExclusive, toWibDateString, type PeriodBounds } from "@/lib/wib";

export interface TransactionFilters {
  search?: string;
  status?: "ALL" | "ACTIVE" | "VOIDED";
  product_id?: string;
  cashier_id?: string;
  start?: string;
  end?: string;
  page?: number;
}

export interface TransactionList {
  rows: Transaction[];
  total: number;
  page: number;
  pageCount: number;
}

class RuleError extends Error {}

export async function listTransactions(filters: TransactionFilters): Promise<TransactionList> {
  const { limit, offset } = paginationFor(filters.page ?? 1);
  const start = filters.start ? parseDateParam(filters.start) : null;
  const end = filters.end ? parseWibDateEndExclusive(filters.end) : null;
  if ((filters.start && !start) || (filters.end && !end)) {
    return { rows: [], total: 0, page: 1, pageCount: 1 };
  }
  if (filters.product_id && !isUuid(filters.product_id)) {
    return { rows: [], total: 0, page: 1, pageCount: 1 };
  }
  if (filters.cashier_id && !isUuid(filters.cashier_id)) {
    return { rows: [], total: 0, page: 1, pageCount: 1 };
  }

  const conditions: string[] = [];
  const params: unknown[] = [];
  const add = (sql: string, value: unknown) => {
    params.push(value);
    conditions.push(sql.replaceAll("$?", `$${params.length}`));
  };

  if (filters.status && filters.status !== "ALL") add("t.status = $?", filters.status);
  if (filters.cashier_id) add("t.created_by = $?", filters.cashier_id);
  if (filters.product_id) {
    add(
      "EXISTS (SELECT 1 FROM transaction_items ti WHERE ti.transaction_id = t.id AND ti.product_id = $?)",
      filters.product_id,
    );
  }
  if (start) add("t.created_at >= $?", start);
  if (end) add("t.created_at < $?", end);
  const query = (filters.search ?? "").trim().toLowerCase();
  if (query) {
    add(
      `(LOWER(t.transaction_code) LIKE $? OR LOWER(c.full_name) LIKE $? OR t.citizen_nik LIKE $?
        OR EXISTS (SELECT 1 FROM transaction_items ti WHERE ti.transaction_id = t.id
          AND (LOWER(ti.product_name_snapshot) LIKE $? OR LOWER(ti.unit_snapshot) LIKE $?)))`,
      `%${query}%`,
    );
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const from = `FROM transactions t JOIN citizens c ON c.nik = t.citizen_nik ${where}`;
  const countResult = await withTransaction(async (client) => {
    const count = await client.query<{ total: number }>(`SELECT COUNT(*)::int AS total ${from}`, params);
    const rows = await client.query<TransactionRow>(
      `SELECT t.* ${from} ORDER BY t.created_at DESC, t.transaction_code DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset],
    );
    return { total: Number(count.rows[0]?.total ?? 0), rows: rows.rows };
  });

  const itemsByTrx = await fetchItemsByTransactionIds(countResult.rows.map((r) => r.id));
  return {
    rows: countResult.rows.map((row) => mapTransaction(row, itemsByTrx.get(row.id) ?? [])),
    total: countResult.total,
    page: Math.max(1, filters.page ?? 1),
    pageCount: Math.max(1, Math.ceil(countResult.total / limit)),
  };
}

export async function getCitizenNames(niks: string[]): Promise<Record<string, string>> {
  if (niks.length === 0) return {};
  const rows = await queryRows<{ nik: string; full_name: string }>(
    "SELECT nik, full_name FROM citizens WHERE nik = ANY($1::char(16)[])",
    [niks],
  );
  return Object.fromEntries(rows.map((row) => [row.nik.trim(), row.full_name]));
}

export async function hasAnyTransactions(): Promise<boolean> {
  const rows = await queryRows<{ has_rows: boolean }>(
    "SELECT EXISTS(SELECT 1 FROM transactions) AS has_rows",
  );
  return Boolean(rows[0]?.has_rows);
}

async function fetchItemsByTransactionIds(ids: string[]): Promise<Map<string, TransactionItem[]>> {
  const map = new Map<string, TransactionItem[]>();
  if (ids.length === 0) return map;
  const rows = await withTransaction(async (client) => {
    const result = await client.query<TransactionItemRow>(
      "SELECT * FROM transaction_items WHERE transaction_id = ANY($1::uuid[]) ORDER BY id ASC",
      [ids],
    );
    return result.rows;
  });
  for (const row of rows) {
    const list = map.get(row.transaction_id) ?? [];
    list.push(mapTransactionItem(row));
    map.set(row.transaction_id, list);
  }
  return map;
}

async function generateTransactionCode(client: DbClient, now: Date): Promise<string> {
  const dateKey = toWibDateString(now).replaceAll("-", "");
  const prefix = `TRX-${dateKey}-`;
  await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`kdmp-trx-code:${dateKey}`]);
  const result = await client.query<{ transaction_code: string }>(
    "SELECT transaction_code FROM transactions WHERE transaction_code LIKE $1 ORDER BY transaction_code DESC LIMIT 1",
    [`${prefix}%`],
  );
  const last = result.rows[0]?.transaction_code;
  const seq = last ? Number(last.slice(prefix.length)) : 0;
  return `${prefix}${String((Number.isFinite(seq) ? seq : 0) + 1).padStart(3, "0")}`;
}

export interface SaveTransactionInput {
  nik: string;
  citizen_name?: string;
  items: Array<{ product_id: string; quantity: number }>;
}

export async function createTransaction(
  actor: SessionUser,
  input: SaveTransactionInput,
): Promise<ActionResult<{ transaction: Transaction; citizenCreated: boolean }>> {
  const parsed = transactionInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: firstIssue(parsed.error).items ?? "Data transaksi tidak valid." };
  }
  const { nik } = parsed.data;
  if (parsed.data.items.some((item) => !isUuid(item.product_id))) {
    return { ok: false, error: "Produk tidak ditemukan atau sudah dinonaktifkan." };
  }

  try {
    const saved = await withTransaction(async (client) => {
      const now = await dbNow(client);
      await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [nik]);

      const merged = new Map<string, number>();
      for (const item of parsed.data.items) {
        merged.set(item.product_id, (merged.get(item.product_id) ?? 0) + item.quantity);
      }
      const chosen = [...merged.entries()]
        .map(([product_id, quantity]) => ({ product_id, quantity }))
        .filter((item) => item.quantity > 0);
      if (chosen.length === 0) {
        throw new RuleError("Pilih minimal satu produk dengan jumlah lebih dari 0.");
      }

      const productRows = await client.query<ProductRow>(
        "SELECT * FROM products WHERE id = ANY($1::uuid[]) FOR SHARE",
        [chosen.map((item) => item.product_id)],
      );
      const products = productRows.rows.map(mapProduct);
      const byId = new Map(products.map((p) => [p.id, p]));
      for (const item of chosen) {
        const product = byId.get(item.product_id);
        if (!product || !product.is_active) {
          throw new RuleError("Produk tidak ditemukan atau sudah dinonaktifkan.");
        }
      }

      const bounds: Record<"DAILY" | "WEEKLY" | "MONTHLY", PeriodBounds> = {
        DAILY: getPeriodBounds("DAILY", now),
        WEEKLY: getPeriodBounds("WEEKLY", now),
        MONTHLY: getPeriodBounds("MONTHLY", now),
      };
      const starts = products.map((p) => bounds[p.period_type].start.getTime());
      const usage = await client.query<{
        product_id: string;
        quantity: number;
        created_at: Date | string;
      }>(
        `SELECT ti.product_id, ti.quantity, t.created_at
         FROM transaction_items ti
         JOIN transactions t ON t.id = ti.transaction_id
         WHERE t.citizen_nik = $1 AND t.status = 'ACTIVE' AND t.created_at >= $2`,
        [nik, new Date(Math.min(...starts))],
      );
      const quotas = buildQuotaInfos(products, usage.rows, bounds);
      const remainingById = new Map(quotas.map((q) => [q.product.id, q.remaining]));
      for (const item of chosen) {
        const product = byId.get(item.product_id)!;
        const remaining = remainingById.get(product.id) ?? 0;
        if (item.quantity > remaining) {
          throw new RuleError(
            remaining === 0
              ? `Kuota ${product.name} sudah habis untuk periode ini.`
              : `Jumlah ${product.name} melebihi sisa kuota (tersisa ${remaining} ${product.unit}).`,
          );
        }
      }

      const existingCitizen = await client.query<CitizenRow>(
        "SELECT * FROM citizens WHERE nik = $1 FOR UPDATE",
        [nik],
      );
      let citizenCreated = false;
      let citizen: Citizen;
      if (existingCitizen.rows[0]) {
        citizen = mapCitizen(existingCitizen.rows[0]);
      } else {
        const nameParsed = citizenNameSchema.safeParse(input.citizen_name ?? "");
        if (!nameParsed.success) {
          throw new RuleError("Nama lengkap warga wajib diisi (2–100 karakter).");
        }
        const inserted = await client.query<CitizenRow>(
          "INSERT INTO citizens (nik, full_name) VALUES ($1, $2) RETURNING *",
          [nik, nameParsed.data],
        );
        citizen = mapCitizen(inserted.rows[0]);
        citizenCreated = true;
      }

      const code = await generateTransactionCode(client, now);
      const trx = await client.query<TransactionRow>(
        `INSERT INTO transactions (transaction_code, citizen_nik, status, created_by, created_at)
         VALUES ($1, $2, 'ACTIVE', $3, $4) RETURNING *`,
        [code, nik, actor.id, now],
      );
      const trxRow = trx.rows[0];
      const items: TransactionItem[] = [];
      for (const chosenItem of chosen) {
        const product = byId.get(chosenItem.product_id)!;
        const inserted = await client.query<TransactionItemRow>(
          `INSERT INTO transaction_items
            (transaction_id, product_id, quantity, product_name_snapshot, unit_snapshot)
           VALUES ($1, $2, $3, $4, $5) RETURNING *`,
          [trxRow.id, product.id, chosenItem.quantity, product.name, product.unit],
        );
        items.push(mapTransactionItem(inserted.rows[0]));
      }
      return { transaction: mapTransaction(trxRow, items), citizen, citizenCreated };
    });
    return { ok: true, data: saved };
  } catch (error) {
    if (error instanceof RuleError) return { ok: false, error: error.message };
    throw error;
  }
}

export async function voidTransaction(
  actor: SessionUser,
  transactionId: string,
  reason: string,
): Promise<ActionResult<Transaction>> {
  const reasonParsed = voidReasonSchema.safeParse(reason);
  if (!reasonParsed.success) {
    return { ok: false, error: reasonParsed.error.issues[0]?.message ?? "Alasan pembatalan tidak valid." };
  }
  if (!isUuid(transactionId)) return { ok: false, error: "Transaksi tidak ditemukan." };

  try {
    const updated = await withTransaction(async (client) => {
      const now = await dbNow(client);
      const actorRow = await client.query<{
        id: string;
        full_name: string;
        username: string;
        role: "ADMIN" | "PETUGAS";
        is_active: boolean;
      }>("SELECT id, full_name, username, role, is_active FROM users WHERE id = $1 FOR SHARE", [actor.id]);
      const currentActor = actorRow.rows[0];
      if (!currentActor || !currentActor.is_active) {
        throw new RuleError("Sesi tidak aktif. Silakan masuk kembali.");
      }
      const trxResult = await client.query<TransactionRow>(
        "SELECT * FROM transactions WHERE id = $1 FOR UPDATE",
        [transactionId],
      );
      const trx = trxResult.rows[0];
      if (!trx) throw new RuleError("Transaksi tidak ditemukan.");

      const eligibility = canVoidTransaction(
        { id: currentActor.id, role: currentActor.role },
        mapTransaction(trx, []),
        now,
      );
      if (!eligibility.allowed) throw new RuleError(eligibility.message);

      const update = await client.query<TransactionRow>(
        `UPDATE transactions
         SET status = 'VOIDED', voided_by = $2, voided_at = $3, void_reason = $4
         WHERE id = $1 AND status = 'ACTIVE' RETURNING *`,
        [transactionId, currentActor.id, now, reasonParsed.data],
      );
      const row = update.rows[0];
      if (!row) throw new RuleError("Transaksi sudah dibatalkan.");

      const itemRows = await client.query<TransactionItemRow>(
        "SELECT * FROM transaction_items WHERE transaction_id = $1 ORDER BY id ASC",
        [transactionId],
      );
      const items = itemRows.rows.map(mapTransactionItem);
      const citizenRows = await client.query<{ full_name: string }>(
        "SELECT full_name FROM citizens WHERE nik = $1",
        [trx.citizen_nik],
      );
      await client.query(
        `INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, metadata)
         VALUES ($1, 'VOID_TRANSACTION', 'transaction', $2, $3::jsonb)`,
        [
          currentActor.id,
          trx.id,
          JSON.stringify({
            transaction_code: trx.transaction_code,
            nik_masked: maskNik(trx.citizen_nik),
            citizen_name: citizenRows.rows[0]?.full_name ?? "-",
            reason: reasonParsed.data,
            items: items.map((item) => ({
              product_name: item.product_name_snapshot,
              quantity: item.quantity,
            })),
          }),
        ],
      );
      return mapTransaction(row, items);
    });
    return { ok: true, data: updated };
  } catch (error) {
    if (error instanceof RuleError) return { ok: false, error: error.message };
    throw error;
  }
}
