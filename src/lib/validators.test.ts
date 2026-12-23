import { describe, expect, it } from "vitest";
import {
  exportRequestSchema,
  loginSchema,
  passwordChangeSchema,
  passwordResetSchema,
  productFormSchema,
  reportFilterSchema,
  transactionInputSchema,
  userCreateSchema,
  voidReasonSchema,
} from "./validators";

describe("validasi produk", () => {
  const base = {
    name: "Minyakita",
    unit: "liter",
    max_quota: "4",
    period_type: "WEEKLY" as const,
  };

  it("menerima data valid dan mengubah angka menjadi number", () => {
    const parsed = productFormSchema.parse(base);
    expect(parsed.max_quota).toBe(4);
    expect("display_order" in parsed).toBe(false);
  });

  it("mengabaikan urutan tampilan yang dikirim dari client", () => {
    const parsed = productFormSchema.safeParse({ ...base, display_order: "99" });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect("display_order" in parsed.data).toBe(false);
    }
  });

  it("menolak nama, satuan, kuota, dan periode yang tidak sesuai batas", () => {
    expect(productFormSchema.safeParse({ ...base, name: "A" }).success).toBe(false);
    expect(productFormSchema.safeParse({ ...base, name: "A".repeat(101) }).success).toBe(false);
    expect(productFormSchema.safeParse({ ...base, unit: "" }).success).toBe(false);
    expect(productFormSchema.safeParse({ ...base, unit: "x".repeat(31) }).success).toBe(false);
    expect(productFormSchema.safeParse({ ...base, max_quota: "0" }).success).toBe(false);
    expect(productFormSchema.safeParse({ ...base, max_quota: "1001" }).success).toBe(false);
    expect(productFormSchema.safeParse({ ...base, max_quota: "2.5" }).success).toBe(false);
    expect(productFormSchema.safeParse({ ...base, period_type: "YEARLY" }).success).toBe(false);
  });
});

describe("validasi transaksi dan void", () => {
  it("menormalkan NIK berformat dan menolak NIK kurang dari 16 digit", () => {
    const valid = transactionInputSchema.safeParse({
      nik: "3314 0112 0585 0001",
      citizen_name: "",
      items: [{ product_id: "p1", quantity: 2 }],
    });
    expect(valid.success).toBe(true);
    if (valid.success) expect(valid.data.nik).toBe("3314011205850001");

    expect(
      transactionInputSchema.safeParse({
        nik: "3314 0112 0585 000",
        citizen_name: "",
        items: [{ product_id: "p1", quantity: 1 }],
      }).success,
    ).toBe(false);
  });

  it("menolak transaksi tanpa item berjumlah positif", () => {
    expect(
      transactionInputSchema.safeParse({
        nik: "3314011205850001",
        citizen_name: "",
        items: [{ product_id: "p1", quantity: 0 }],
      }).success,
    ).toBe(false);
    expect(
      transactionInputSchema.safeParse({
        nik: "3314011205850001",
        citizen_name: "",
        items: [],
      }).success,
    ).toBe(false);
  });

  it("membatasi alasan void 5–255 karakter", () => {
    expect(voidReasonSchema.safeParse("abcd").success).toBe(false);
    expect(voidReasonSchema.safeParse("  abcde  ").success).toBe(true);
    expect(voidReasonSchema.safeParse("x".repeat(255)).success).toBe(true);
    expect(voidReasonSchema.safeParse("x".repeat(256)).success).toBe(false);
  });
});

describe("validasi akun", () => {
  const base = { full_name: "Rudi Hartono", username: "rudi.h_01", role: "PETUGAS" as const, password: "rahasia123" };

  it("menerima username sesuai pola dan menolak yang tidak sesuai", () => {
    expect(userCreateSchema.safeParse(base).success).toBe(true);
    expect(userCreateSchema.safeParse({ ...base, username: "ab" }).success).toBe(false);
    expect(userCreateSchema.safeParse({ ...base, username: "a".repeat(31) }).success).toBe(false);
    expect(userCreateSchema.safeParse({ ...base, username: "Rudi" }).success).toBe(false);
    expect(userCreateSchema.safeParse({ ...base, username: "rudi hartono" }).success).toBe(false);
    expect(userCreateSchema.safeParse({ ...base, username: "rudi@koperasi" }).success).toBe(false);
  });

  it("mewajibkan password minimal 8 karakter dan konfirmasi yang cocok", () => {
    expect(userCreateSchema.safeParse({ ...base, password: "1234567" }).success).toBe(false);
    expect(passwordResetSchema.safeParse({ password: "12345678", confirm_password: "12345678" }).success).toBe(true);
    const mismatch = passwordResetSchema.safeParse({ password: "12345678", confirm_password: "12345679" });
    expect(mismatch.success).toBe(false);
    expect(
      passwordChangeSchema.safeParse({
        current_password: "lama1234",
        password: "baru12345",
        confirm_password: "baru12345",
      }).success,
    ).toBe(true);
  });

  it("login menormalkan username dan mewajibkan password", () => {
    const parsed = loginSchema.parse({ username: "  Petugas ", password: "x" });
    expect(parsed.username).toBe("petugas");
    expect(loginSchema.safeParse({ username: "admin", password: "" }).success).toBe(false);
  });
});

describe("validasi laporan dan ekspor", () => {
  const valid = {
    start: "2026-12-21",
    end: "2026-12-22",
    product_id: "",
    cashier_id: "",
    status: "ALL" as const,
  };

  it("menerima rentang tanggal valid", () => {
    expect(reportFilterSchema.safeParse(valid).success).toBe(true);
    expect(reportFilterSchema.safeParse({ ...valid, start: "2025-12-31", end: "2026-12-31" }).success).toBe(true);
  });

  it("menolak tanggal terbalik, tanggal mustahil, dan rentang > 366 hari", () => {
    expect(reportFilterSchema.safeParse({ ...valid, start: "2026-12-22", end: "2026-12-21" }).success).toBe(false);
    expect(reportFilterSchema.safeParse({ ...valid, start: "2026-02-31", end: "2026-03-01" }).success).toBe(false);
    expect(reportFilterSchema.safeParse({ ...valid, start: "2025-12-31", end: "2027-01-01" }).success).toBe(false);
    expect(reportFilterSchema.safeParse({ ...valid, start: "", end: "2026-12-22" }).success).toBe(false);
  });

  it("memvalidasi format dan filter permintaan ekspor", () => {
    expect(exportRequestSchema.safeParse({ format: "csv", ...valid }).success).toBe(true);
    expect(exportRequestSchema.safeParse({ format: "xlsx", ...valid }).success).toBe(true);
    expect(exportRequestSchema.safeParse({ format: "pdf", ...valid }).success).toBe(false);
    expect(exportRequestSchema.safeParse({ format: "csv", ...valid, start: "2026-12-23" }).success).toBe(false);
  });
});
