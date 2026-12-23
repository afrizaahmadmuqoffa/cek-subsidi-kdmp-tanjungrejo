import { describe, expect, it } from "vitest";
import { computeProductQuota, getUsedQuota, quotaStatusFor } from "./quota";
import type { Product, Transaction } from "./types";

const product: Product = {
  id: "prod-minyakita",
  name: "Minyakita",
  unit: "liter",
  max_quota: 4,
  period_type: "WEEKLY",
  is_active: true,
  display_order: 1,
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-01-01T00:00:00.000Z",
};

function trx(
  id: string,
  createdAt: string,
  status: "ACTIVE" | "VOIDED",
  quantity: number,
  nik = "3314011205850001",
  productId = "prod-minyakita",
): Transaction {
  return {
    id,
    transaction_code: `TRX-${id}`,
    citizen_nik: nik,
    status,
    created_by: "user-petugas",
    created_at: createdAt,
    voided_by: null,
    voided_at: null,
    void_reason: null,
    items: [
      {
        id: `${id}-item-1`,
        transaction_id: id,
        product_id: productId,
        product_name_snapshot: "Minyakita",
        unit_snapshot: "liter",
        quantity,
      },
    ],
  };
}

describe("quota", () => {
  const now = new Date("2026-12-22T03:00:00.000Z");

  it("menghitung pemakaian hanya dari transaksi ACTIVE dalam periode berjalan WIB", () => {
    const transactions = [
      trx("a", "2026-12-21T00:00:00.000Z", "ACTIVE", 2),
      trx("b", "2026-12-27T16:59:59.000Z", "ACTIVE", 1),
      trx("c", "2026-12-27T17:00:00.000Z", "ACTIVE", 4),
      trx("d", "2026-12-20T16:59:59.000Z", "ACTIVE", 4),
      trx("e", "2026-12-22T01:00:00.000Z", "VOIDED", 4),
      trx("f", "2026-12-22T01:00:00.000Z", "ACTIVE", 4, "3314011502780002"),
      trx("g", "2026-12-22T01:00:00.000Z", "ACTIVE", 4, "3314011205850001", "prod-gula"),
    ];
    expect(getUsedQuota(transactions, "3314011205850001", product, now)).toBe(3);
    const quota = computeProductQuota(product, transactions, "3314011205850001", now);
    expect(quota.used).toBe(3);
    expect(quota.remaining).toBe(1);
    expect(quota.status).toBe("limited");
    expect(quota.ruleLabel).toBe("4 liter / minggu");
  });

  it("sisa kuota tidak pernah negatif", () => {
    const transactions = [
      trx("a", "2026-12-21T00:00:00.000Z", "ACTIVE", 7),
    ];
    const quota = computeProductQuota(product, transactions, "3314011205850001", now);
    expect(quota.remaining).toBe(0);
    expect(quota.status).toBe("empty");
  });

  it("menentukan badge status sesuai aturan", () => {
    expect(quotaStatusFor(4, 2)).toBe("available");
    expect(quotaStatusFor(4, 1)).toBe("limited");
    expect(quotaStatusFor(10, 5)).toBe("available");
    expect(quotaStatusFor(10, 2)).toBe("limited");
    expect(quotaStatusFor(4, 0)).toBe("empty");
    expect(quotaStatusFor(1, 1)).toBe("limited");
  });
});
