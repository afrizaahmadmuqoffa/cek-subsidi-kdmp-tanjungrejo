import type { Role, SessionUser, Transaction, User } from "./types";

export const LIMITS = {
  citizenName: { min: 2, max: 100 },
  productName: { min: 2, max: 100 },
  unit: { min: 1, max: 30 },
  maxQuota: { min: 1, max: 1000 },
  username: { min: 3, max: 30 },
  password: { min: 8 },
  voidReason: { min: 5, max: 255 },
  reportMaxDays: 366,
  pageSize: 25,
} as const;

export const VOID_WINDOW_MS = 15 * 60 * 1000;

export const VOID_EXPIRED_MESSAGE =
  "Batas waktu pembatalan 15 menit telah berakhir. Hubungi Admin untuk membatalkan transaksi ini.";

export type VoidDenialCode = "NOT_ACTIVE" | "NOT_OWNER" | "WINDOW_EXPIRED";

export type VoidEligibility =
  | { allowed: true }
  | { allowed: false; code: VoidDenialCode; message: string };

export function canVoidTransaction(
  actor: Pick<SessionUser, "id" | "role">,
  trx: Pick<Transaction, "status" | "created_by" | "created_at">,
  now: Date = new Date(),
): VoidEligibility {
  if (trx.status !== "ACTIVE") {
    return {
      allowed: false,
      code: "NOT_ACTIVE",
      message: "Transaksi ini sudah dibatalkan (VOID) dan tidak dapat diubah kembali.",
    };
  }
  if (actor.role === "ADMIN") return { allowed: true };
  if (trx.created_by !== actor.id) {
    return {
      allowed: false,
      code: "NOT_OWNER",
      message: "Transaksi ini dibuat oleh petugas lain. Hubungi Admin untuk membatalkan.",
    };
  }
  const elapsed = now.getTime() - new Date(trx.created_at).getTime();
  if (elapsed > VOID_WINDOW_MS) {
    return { allowed: false, code: "WINDOW_EXPIRED", message: VOID_EXPIRED_MESSAGE };
  }
  return { allowed: true };
}

export function voidWindowRemainingSeconds(
  trx: Pick<Transaction, "created_at">,
  now: Date = new Date(),
): number {
  const elapsed = now.getTime() - new Date(trx.created_at).getTime();
  return Math.max(0, Math.ceil((VOID_WINDOW_MS - elapsed) / 1000));
}

export function countActiveAdmins(users: User[]): number {
  return users.filter((u) => u.role === "ADMIN" && u.is_active).length;
}

export function validateUserDeactivation(
  actor: Pick<SessionUser, "id">,
  target: Pick<User, "id" | "role" | "is_active">,
  users: User[],
): string | null {
  if (target.id === actor.id) {
    return "Anda tidak dapat menonaktifkan akun sendiri.";
  }
  if (target.role === "ADMIN" && target.is_active && countActiveAdmins(users) <= 1) {
    return "Sistem memerlukan minimal satu Admin aktif. Jadikan pengguna lain Admin terlebih dahulu.";
  }
  return null;
}

export function validateRoleChange(
  target: Pick<User, "role" | "is_active">,
  newRole: Role,
  users: User[],
): string | null {
  if (
    target.role === "ADMIN" &&
    target.is_active &&
    newRole !== "ADMIN" &&
    countActiveAdmins(users) <= 1
  ) {
    return "Sistem memerlukan minimal satu Admin aktif. Jadikan pengguna lain Admin terlebih dahulu.";
  }
  return null;
}

export function validateUsername(value: string): string | null {
  if (value.length < LIMITS.username.min) return "Username minimal 3 karakter.";
  if (value.length > LIMITS.username.max) return "Username maksimal 30 karakter.";
  if (!/^[a-z0-9._]+$/.test(value)) {
    return "Username hanya boleh huruf kecil, angka, titik, dan garis bawah (tanpa spasi).";
  }
  return null;
}

export function validatePassword(value: string): string | null {
  if (value.length < LIMITS.password.min) return "Password minimal 8 karakter.";
  return null;
}
