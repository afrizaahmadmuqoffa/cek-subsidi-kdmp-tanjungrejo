import type {
  AuditAction,
  AuditEntityType,
  QuotaPeriod,
  Role,
  TransactionStatus,
} from "./types";

export const ROLE_LABEL: Record<Role, string> = {
  ADMIN: "Admin",
  PETUGAS: "Petugas",
};

export const PERIOD_LABEL: Record<QuotaPeriod, string> = {
  DAILY: "Harian",
  WEEKLY: "Mingguan",
  MONTHLY: "Bulanan",
};

export const PERIOD_UNIT: Record<QuotaPeriod, string> = {
  DAILY: "hari",
  WEEKLY: "minggu",
  MONTHLY: "bulan",
};

export const PERIOD_RESET_HINT: Record<QuotaPeriod, string> = {
  DAILY: "Reset setiap pukul 00.00 WIB.",
  WEEKLY: "Reset setiap Senin pukul 00.00 WIB.",
  MONTHLY: "Reset setiap tanggal 1 pukul 00.00 WIB.",
};

export const TX_STATUS_LABEL: Record<TransactionStatus, string> = {
  ACTIVE: "Aktif",
  VOIDED: "Dibatalkan",
};

export const QUOTA_STATUS_LABEL = {
  available: "Boleh Beli",
  limited: "Sisa Terbatas",
  empty: "Kuota Habis",
} as const;

export const AUDIT_ACTION_LABEL: Record<AuditAction, string> = {
  VOID_TRANSACTION: "Pembatalan Transaksi (Void)",
  CREATE_PRODUCT: "Produk Ditambahkan",
  UPDATE_PRODUCT: "Data Produk Diubah",
  UPDATE_PRODUCT_QUOTA: "Aturan Kuota Diubah",
  ACTIVATE_PRODUCT: "Produk Diaktifkan",
  DEACTIVATE_PRODUCT: "Produk Dinonaktifkan",
  UPDATE_CITIZEN_NAME: "Nama Warga Dikoreksi",
  CREATE_USER: "Akun Pengguna Dibuat",
  UPDATE_USER: "Akun Pengguna Diperbarui",
  RESET_PASSWORD: "Password Direset",
  ACTIVATE_USER: "Akun Diaktifkan",
  DEACTIVATE_USER: "Akun Dinonaktifkan",
};

export const AUDIT_ENTITY_LABEL: Record<AuditEntityType, string> = {
  transaction: "Transaksi",
  product: "Produk",
  user: "Pengguna",
  citizen: "Warga",
};

export type AuditCategory = "void" | "product" | "user" | "citizen";

export function auditCategory(action: AuditAction): AuditCategory {
  if (action === "VOID_TRANSACTION") return "void";
  if (action.endsWith("_PRODUCT") || action === "UPDATE_PRODUCT_QUOTA") return "product";
  if (action.endsWith("_USER") || action === "RESET_PASSWORD") return "user";
  return "citizen";
}

export const AUDIT_CATEGORY_LABEL: Record<AuditCategory, string> = {
  void: "Pembatalan Void",
  product: "Produk & Kuota",
  user: "Akun & Akses",
  citizen: "Data Warga",
};
