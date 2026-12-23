import {
  PERIOD_UNIT,
  ROLE_LABEL,
  auditCategory,
  type AuditCategory,
} from "./labels";
import type { AuditAction, AuditLog, QuotaPeriod, Role } from "./types";

function text(meta: Record<string, unknown>, key: string): string {
  const value = meta[key];
  if (typeof value === "string" || typeof value === "number") return String(value);
  return "";
}

function num(meta: Record<string, unknown>, key: string): number | null {
  const value = Number(meta[key]);
  return Number.isFinite(value) ? value : null;
}

function roleLabel(value: string): string {
  return value === "ADMIN" || value === "PETUGAS" ? ROLE_LABEL[value as Role] : value || "-";
}

function periodUnit(value: string): string {
  return value === "DAILY" || value === "WEEKLY" || value === "MONTHLY"
    ? PERIOD_UNIT[value as QuotaPeriod]
    : value || "-";
}

export function auditSummary(log: Pick<AuditLog, "action" | "entity_id" | "metadata">): string {
  const meta = log.metadata ?? {};
  const action: AuditAction = log.action;

  switch (action) {
    case "VOID_TRANSACTION": {
      const code = text(meta, "transaction_code") || log.entity_id;
      const reason = text(meta, "reason");
      return `Transaksi ${code} dibatalkan. Alasan: ${reason || "-"}`;
    }
    case "CREATE_PRODUCT": {
      const name = text(meta, "name") || text(meta, "product_name");
      return `${name}: kuota ${text(meta, "max_quota")} ${text(meta, "unit")} per ${periodUnit(text(meta, "period_type"))}.`;
    }
    case "UPDATE_PRODUCT": {
      const name = text(meta, "new_name") || text(meta, "product_name");
      const parts: string[] = [];
      const oldName = text(meta, "old_name");
      const newName = text(meta, "new_name");
      const oldUnit = text(meta, "old_unit");
      const newUnit = text(meta, "new_unit");
      const oldOrder = meta.old_display_order;
      const newOrder = meta.new_display_order;
      if (oldName !== newName) parts.push(`nama "${oldName}" → "${newName}"`);
      if (oldUnit !== newUnit) parts.push(`satuan "${oldUnit}" → "${newUnit}"`);
      if (oldOrder !== newOrder) parts.push(`urutan ${oldOrder} → ${newOrder}`);
      return `${name}: ${parts.join("; ") || "detail produk diperbarui"}.`;
    }
    case "UPDATE_PRODUCT_QUOTA": {
      const name = text(meta, "product_name") || log.entity_id;
      const oldMax = num(meta, "old_max_quota");
      const newMax = num(meta, "new_max_quota");
      const oldPeriod = text(meta, "old_period_type");
      const newPeriod = text(meta, "new_period_type");
      const parts: string[] = [];
      if (oldMax !== null && newMax !== null && oldMax !== newMax) {
        parts.push(`batas kuota ${oldMax} → ${newMax}`);
      }
      if (oldPeriod !== newPeriod) {
        parts.push(`periode ${periodUnit(oldPeriod)} → ${periodUnit(newPeriod)}`);
      }
      return `${name}: ${parts.join(", ") || "aturan kuota diperbarui"}.`;
    }
    case "ACTIVATE_PRODUCT": {
      const name = text(meta, "product_name") || log.entity_id;
      return `Produk ${name} diaktifkan kembali di layar Cek Kuota.`;
    }
    case "DEACTIVATE_PRODUCT": {
      const name = text(meta, "product_name") || log.entity_id;
      return `Produk ${name} dinonaktifkan; riwayat dan laporan tetap tersimpan.`;
    }
    case "UPDATE_CITIZEN_NAME": {
      const oldName = text(meta, "old_name");
      const newName = text(meta, "new_name");
      return `Nama warga dikoreksi dari "${oldName}" menjadi "${newName}".`;
    }
    case "CREATE_USER": {
      return `Akun @${text(meta, "username")} (${text(meta, "full_name")}) dibuat dengan peran ${roleLabel(text(meta, "role"))}.`;
    }
    case "UPDATE_USER": {
      const parts: string[] = [];
      const oldName = text(meta, "old_full_name");
      const newName = text(meta, "new_full_name");
      const oldRole = text(meta, "old_role");
      const newRole = text(meta, "new_role");
      if (oldName !== newName) parts.push(`nama "${oldName}" → "${newName}"`);
      if (oldRole !== newRole) parts.push(`peran ${roleLabel(oldRole)} → ${roleLabel(newRole)}`);
      return `Akun @${text(meta, "username") || log.entity_id}: ${parts.join("; ") || "profil diperbarui"}.`;
    }
    case "RESET_PASSWORD": {
      const username = text(meta, "username") || log.entity_id;
      return meta.self === true
        ? `Password akun @${username} diubah sendiri.`
        : `Password akun @${username} direset oleh Admin.`;
    }
    case "ACTIVATE_USER": {
      return `Akun @${text(meta, "username")} diaktifkan.`;
    }
    case "DEACTIVATE_USER": {
      return `Akun @${text(meta, "username")} dinonaktifkan dan tidak dapat masuk lagi.`;
    }
    default:
      return "Aktivitas tercatat.";
  }
}

export function auditCategoryOf(log: Pick<AuditLog, "action">): AuditCategory {
  return auditCategory(log.action);
}
