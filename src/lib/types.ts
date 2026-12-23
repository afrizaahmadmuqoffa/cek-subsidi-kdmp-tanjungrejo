export type Role = "ADMIN" | "PETUGAS";
export type QuotaPeriod = "DAILY" | "WEEKLY" | "MONTHLY";
export type TransactionStatus = "ACTIVE" | "VOIDED";

export interface SessionUser {
  id: string;
  full_name: string;
  username: string;
  role: Role;
}

export interface User {
  id: string;
  full_name: string;
  username: string;
  role: Role;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  password_updated_at?: string;
}

export interface Citizen {
  nik: string;
  full_name: string;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  name: string;
  unit: string;
  max_quota: number;
  period_type: QuotaPeriod;
  is_active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface TransactionItem {
  id: string;
  transaction_id: string;
  product_id: string;
  product_name_snapshot: string;
  unit_snapshot: string;
  quantity: number;
}

export interface Transaction {
  id: string;
  transaction_code: string;
  citizen_nik: string;
  status: TransactionStatus;
  created_by: string;
  created_at: string;
  voided_by: string | null;
  voided_at: string | null;
  void_reason: string | null;
  items: TransactionItem[];
}

export type AuditAction =
  | "VOID_TRANSACTION"
  | "CREATE_PRODUCT"
  | "UPDATE_PRODUCT"
  | "UPDATE_PRODUCT_QUOTA"
  | "ACTIVATE_PRODUCT"
  | "DEACTIVATE_PRODUCT"
  | "UPDATE_CITIZEN_NAME"
  | "CREATE_USER"
  | "UPDATE_USER"
  | "RESET_PASSWORD"
  | "ACTIVATE_USER"
  | "DEACTIVATE_USER";

export type AuditEntityType = "transaction" | "product" | "user" | "citizen";

export interface AuditLog {
  id: string;
  actor_id: string;
  action: AuditAction;
  entity_type: AuditEntityType;
  entity_id: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

