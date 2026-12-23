import type { DbClient } from "@/lib/db";
import type {
  AuditAction,
  AuditEntityType,
  AuditLog,
  Citizen,
  Product,
  QuotaPeriod,
  Role,
  Transaction,
  TransactionItem,
  TransactionStatus,
  User,
} from "@/lib/types";
import { LIMITS } from "@/lib/rules";

export interface ProductRow {
  id: string;
  name: string;
  unit: string;
  max_quota: number;
  period_type: QuotaPeriod;
  is_active: boolean;
  display_order: number;
  created_at: Date | string;
  updated_at: Date | string;
}

export interface UserRow {
  id: string;
  full_name: string;
  username: string;
  role: Role;
  is_active: boolean;
  created_at: Date | string;
  updated_at: Date | string;
}

export interface CitizenRow {
  nik: string;
  full_name: string;
  created_at: Date | string;
  updated_at: Date | string;
}

export interface TransactionRow {
  id: string;
  transaction_code: string;
  citizen_nik: string;
  status: TransactionStatus;
  created_by: string;
  created_at: Date | string;
  voided_by: string | null;
  voided_at: Date | string | null;
  void_reason: string | null;
}

export interface TransactionItemRow {
  id: string;
  transaction_id: string;
  product_id: string;
  product_name_snapshot: string;
  unit_snapshot: string;
  quantity: number;
}

export interface AuditLogRow {
  id: string;
  actor_id: string;
  action: AuditAction;
  entity_type: AuditEntityType;
  entity_id: string;
  metadata: Record<string, unknown> | string;
  created_at: Date | string;
}

export function mapProduct(row: ProductRow): Product {
  return {
    id: row.id,
    name: row.name,
    unit: row.unit,
    max_quota: Number(row.max_quota),
    period_type: row.period_type,
    is_active: row.is_active,
    display_order: Number(row.display_order),
    created_at: toIso(row.created_at),
    updated_at: toIso(row.updated_at),
  };
}

export function mapUser(row: UserRow): User {
  return {
    id: row.id,
    full_name: row.full_name,
    username: row.username,
    role: row.role,
    is_active: row.is_active,
    created_at: toIso(row.created_at),
    updated_at: toIso(row.updated_at),
  };
}

export function mapCitizen(row: CitizenRow): Citizen {
  return {
    nik: row.nik.trim(),
    full_name: row.full_name,
    created_at: toIso(row.created_at),
    updated_at: toIso(row.updated_at),
  };
}

export function mapTransaction(row: TransactionRow, items: TransactionItem[]): Transaction {
  return {
    id: row.id,
    transaction_code: row.transaction_code,
    citizen_nik: row.citizen_nik.trim(),
    status: row.status,
    created_by: row.created_by,
    created_at: toIso(row.created_at),
    voided_by: row.voided_by,
    voided_at: row.voided_at ? toIso(row.voided_at) : null,
    void_reason: row.void_reason,
    items,
  };
}

export function mapTransactionItem(row: TransactionItemRow): TransactionItem {
  return {
    id: row.id,
    transaction_id: row.transaction_id,
    product_id: row.product_id,
    product_name_snapshot: row.product_name_snapshot,
    unit_snapshot: row.unit_snapshot,
    quantity: Number(row.quantity),
  };
}

export function mapAuditLog(row: AuditLogRow): AuditLog {
  let metadata: Record<string, unknown> = {};
  if (typeof row.metadata === "string") {
    try {
      metadata = JSON.parse(row.metadata) as Record<string, unknown>;
    } catch {
      metadata = {};
    }
  } else if (row.metadata && typeof row.metadata === "object") {
    metadata = row.metadata;
  }
  return {
    id: row.id,
    actor_id: row.actor_id,
    action: row.action,
    entity_type: row.entity_type,
    entity_id: row.entity_id.trim(),
    metadata,
    created_at: toIso(row.created_at),
  };
}

export function toIso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : String(value);
}

export function paginationFor(page: number): { limit: number; offset: number } {
  const safe = Number.isFinite(page) && page >= 1 ? Math.floor(page) : 1;
  return { limit: LIMITS.pageSize, offset: (safe - 1) * LIMITS.pageSize };
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_RE.test(value);
}

export async function dbNow(client: DbClient): Promise<Date> {
  const result = await client.query<{ now: Date }>("SELECT NOW() AS now");
  return new Date(result.rows[0].now);
}

export function parsePageNumber(value: string | string[] | undefined): number {
  const raw = Array.isArray(value) ? value[0] : value;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : 1;
}
