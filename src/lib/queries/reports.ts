import { withTransaction } from "@/lib/db";
import { isUuid, paginationFor } from "@/lib/queries/shared";
import type { ReportFilters, ReportRow, ReportSummary } from "@/lib/reports";
import type { TransactionStatus } from "@/lib/types";
import { parseDateParam, parseWibDateEndExclusive } from "@/lib/wib";

interface ReportRowDb {
  created_at: Date | string;
  transaction_code: string;
  nik: string;
  citizen_name: string;
  product_name: string;
  quantity: number;
  unit: string;
  cashier_name: string;
  status: TransactionStatus;
  void_reason: string | null;
}

function buildWhere(filters: ReportFilters): { where: string; params: unknown[] } | null {
  const start = parseDateParam(filters.start);
  const end = parseWibDateEndExclusive(filters.end);
  if (!start || !end) return null;
  if (filters.product_id && !isUuid(filters.product_id)) return null;
  if (filters.cashier_id && !isUuid(filters.cashier_id)) return null;
  const params: unknown[] = [start, end];
  const conditions = ["t.created_at >= $1", "t.created_at < $2"];
  if (filters.status && filters.status !== "ALL") {
    params.push(filters.status);
    conditions.push(`t.status = $${params.length}`);
  }
  if (filters.product_id) {
    params.push(filters.product_id);
    conditions.push(`ti.product_id = $${params.length}`);
  }
  if (filters.cashier_id) {
    params.push(filters.cashier_id);
    conditions.push(`t.created_by = $${params.length}`);
  }
  return { where: conditions.join(" AND "), params };
}

const FROM =
  `FROM transactions t
   JOIN citizens c ON c.nik = t.citizen_nik
   JOIN transaction_items ti ON ti.transaction_id = t.id
   JOIN users u ON u.id = t.created_by`;

const SELECT =
  `SELECT t.created_at, t.transaction_code, c.nik, c.full_name AS citizen_name,
          ti.product_name_snapshot AS product_name, ti.quantity, ti.unit_snapshot AS unit,
          u.full_name AS cashier_name, t.status, t.void_reason
   ${FROM}`;

function mapRow(row: ReportRowDb): ReportRow {
  return {
    created_at: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    transaction_code: row.transaction_code,
    nik: row.nik.trim(),
    citizen_name: row.citizen_name,
    product_name: row.product_name,
    quantity: Number(row.quantity),
    unit: row.unit,
    cashier_name: row.cashier_name,
    status: row.status,
    void_reason: row.void_reason ?? "",
  };
}

export interface ReportPage {
  rows: ReportRow[];
  summary: ReportSummary;
  totalRows: number;
  page: number;
  pageCount: number;
}

export async function getReportPage(filters: ReportFilters, page = 1): Promise<ReportPage> {
  const built = buildWhere(filters);
  if (!built) {
    return {
      rows: [],
      summary: { activeTransactions: 0, voidedTransactions: 0, activeUnits: 0, uniqueCitizens: 0, totalRows: 0 },
      totalRows: 0,
      page: 1,
      pageCount: 1,
    };
  }
  const { where, params } = built;
  const { limit, offset } = paginationFor(page);
  return withTransaction(async (client) => {
    const summaryResult = await client.query<{
      active_transactions: number;
      voided_transactions: number;
      active_units: number;
      unique_citizens: number;
      total_rows: number;
    }>(
      `SELECT
         COUNT(DISTINCT t.id) FILTER (WHERE t.status = 'ACTIVE')::int AS active_transactions,
         COUNT(DISTINCT t.id) FILTER (WHERE t.status = 'VOIDED')::int AS voided_transactions,
         COALESCE(SUM(ti.quantity) FILTER (WHERE t.status = 'ACTIVE'), 0)::int AS active_units,
         COUNT(DISTINCT t.citizen_nik) FILTER (WHERE t.status = 'ACTIVE')::int AS unique_citizens,
         COUNT(*)::int AS total_rows
       ${FROM} WHERE ${where}`,
      params,
    );
    const s = summaryResult.rows[0];
    const rowsResult = await client.query<ReportRowDb>(
      `${SELECT} WHERE ${where}
       ORDER BY t.created_at DESC, t.transaction_code DESC, ti.id ASC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset],
    );
    const totalRows = Number(s.total_rows ?? 0);
    return {
      rows: rowsResult.rows.map(mapRow),
      summary: {
        activeTransactions: Number(s.active_transactions ?? 0),
        voidedTransactions: Number(s.voided_transactions ?? 0),
        activeUnits: Number(s.active_units ?? 0),
        uniqueCitizens: Number(s.unique_citizens ?? 0),
        totalRows,
      },
      totalRows,
      page: Math.max(1, page),
      pageCount: Math.max(1, Math.ceil(totalRows / limit)),
    };
  });
}

export async function getReportRows(filters: ReportFilters): Promise<ReportRow[]> {
  const built = buildWhere(filters);
  if (!built) return [];
  const rows = await withTransaction(async (client) => {
    const result = await client.query<ReportRowDb>(
      `${SELECT} WHERE ${built.where}
       ORDER BY t.created_at DESC, t.transaction_code DESC, ti.id ASC`,
      built.params,
    );
    return result.rows;
  });
  return rows.map(mapRow);
}
