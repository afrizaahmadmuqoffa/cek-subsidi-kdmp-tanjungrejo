import { describe, expect, it } from "vitest";
import {
  canVoidTransaction,
  countActiveAdmins,
  validateRoleChange,
  validateUserDeactivation,
  voidWindowRemainingSeconds,
  type VoidEligibility,
} from "./rules";
import type { SessionUser, Transaction, User } from "./types";

const admin: SessionUser = { id: "user-admin", full_name: "Siti", username: "admin", role: "ADMIN" };
const petugas: SessionUser = { id: "user-petugas", full_name: "Rudi", username: "petugas", role: "PETUGAS" };
const petugas2: SessionUser = { id: "user-budi", full_name: "Budi", username: "budi.s", role: "PETUGAS" };

const created = "2026-12-22T03:00:00.000Z";

function trx(overrides: Partial<Transaction> = {}): Transaction {
  return {
    id: "trx-1",
    transaction_code: "TRX-20261222-001",
    citizen_nik: "3314011205850001",
    status: "ACTIVE",
    created_by: petugas.id,
    created_at: created,
    voided_by: null,
    voided_at: null,
    void_reason: null,
    items: [],
    ...overrides,
  };
}

function denied(result: VoidEligibility): { code: string; message: string } {
  if (result.allowed) throw new Error("Seharusnya ditolak");
  return { code: result.code, message: result.message };
}

describe("aturan void", () => {
  it("Petugas hanya dapat void transaksi miliknya dalam 15 menit", () => {
    const exact = new Date(new Date(created).getTime() + 900 * 1000);
    expect(canVoidTransaction(petugas, trx(), exact)).toEqual({ allowed: true });
    expect(voidWindowRemainingSeconds(trx(), exact)).toBe(0);

    const over = new Date(new Date(created).getTime() + 900 * 1000 + 1);
    expect(denied(canVoidTransaction(petugas, trx(), over))).toEqual({
      code: "WINDOW_EXPIRED",
      message:
        "Batas waktu pembatalan 15 menit telah berakhir. Hubungi Admin untuk membatalkan transaksi ini.",
    });
  });

  it("Petugas tidak dapat void transaksi petugas lain atau yang sudah VOID", () => {
    expect(denied(canVoidTransaction(petugas2, trx(), new Date(created))).code).toBe("NOT_OWNER");
    expect(
      denied(canVoidTransaction(petugas, trx({ status: "VOIDED" }), new Date(created))).code,
    ).toBe("NOT_ACTIVE");
  });

  it("Admin dapat void transaksi ACTIVE siapa pun tanpa batas waktu", () => {
    const yearsLater = new Date("2030-01-01T00:00:00.000Z");
    expect(canVoidTransaction(admin, trx({ created_by: petugas2.id }), yearsLater)).toEqual({
      allowed: true,
    });
    expect(denied(canVoidTransaction(admin, trx({ status: "VOIDED" }), yearsLater)).code).toBe(
      "NOT_ACTIVE",
    );
  });
});

function user(id: string, role: "ADMIN" | "PETUGAS", is_active = true): User {
  return {
    id,
    full_name: id,
    username: id,
    role,
    is_active,
    created_at: created,
    updated_at: created,
  };
}

describe("aturan akun", () => {
  it("Admin tidak dapat menonaktifkan akun sendiri", () => {
    const users = [user("a1", "ADMIN"), user("a2", "ADMIN")];
    expect(validateUserDeactivation({ id: "a1" }, users[0]!, users)).toContain("akun sendiri");
  });

  it("Admin aktif terakhir tidak dapat dinonaktifkan atau diturunkan", () => {
    const users = [user("a1", "ADMIN"), user("p1", "PETUGAS"), user("a2", "ADMIN", false)];
    expect(countActiveAdmins(users)).toBe(1);
    expect(validateUserDeactivation({ id: "p1" }, users[0]!, users)).toContain("minimal satu Admin");
    expect(validateRoleChange(users[0]!, "PETUGAS", users)).toContain("minimal satu Admin");

    const twoAdmins = [user("a1", "ADMIN"), user("a2", "ADMIN")];
    expect(validateUserDeactivation({ id: "a2" }, twoAdmins[0]!, twoAdmins)).toBeNull();
    expect(validateRoleChange(twoAdmins[0]!, "PETUGAS", twoAdmins)).toBeNull();
  });
});
