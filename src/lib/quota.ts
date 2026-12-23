import { PERIOD_UNIT } from "./labels";
import type { Product, QuotaPeriod, Transaction } from "./types";
import { formatWibDateLong, getPeriodBounds, type PeriodBounds } from "./wib";

export type QuotaStatus = "available" | "limited" | "empty";

export interface QuotaInfo {
  product: Product;
  used: number;
  remaining: number;
  status: QuotaStatus;
  bounds: PeriodBounds;
  ruleLabel: string;
  resetLabel: string;
}

export function quotaRuleLabel(product: Pick<Product, "max_quota" | "unit" | "period_type">): string {
  return `${product.max_quota} ${product.unit} / ${PERIOD_UNIT[product.period_type]}`;
}

export function quotaStatusFor(maxQuota: number, remaining: number): QuotaStatus {
  if (remaining <= 0) return "empty";
  if (remaining <= 1 || remaining <= maxQuota * 0.25) return "limited";
  return "available";
}

export function getUsedQuota(
  transactions: Transaction[],
  nik: string,
  product: Pick<Product, "id" | "period_type">,
  at: Date = new Date(),
): number {
  const bounds = getPeriodBounds(product.period_type, at);
  const start = bounds.start.getTime();
  const end = bounds.end.getTime();
  let used = 0;

  for (const trx of transactions) {
    if (trx.citizen_nik !== nik || trx.status !== "ACTIVE") continue;
    const created = new Date(trx.created_at).getTime();
    if (created < start || created >= end) continue;
    for (const item of trx.items) {
      if (item.product_id === product.id) used += item.quantity;
    }
  }
  return used;
}

export function computeProductQuota(
  product: Product,
  transactions: Transaction[],
  nik: string,
  at: Date = new Date(),
): QuotaInfo {
  const bounds = getPeriodBounds(product.period_type, at);
  const used = getUsedQuota(transactions, nik, product, at);
  const remaining = Math.max(0, product.max_quota - used);
  return {
    product,
    used,
    remaining,
    status: quotaStatusFor(product.max_quota, remaining),
    bounds,
    ruleLabel: quotaRuleLabel(product),
    resetLabel: formatWibDateLong(bounds.resetAt, { weekday: true }),
  };
}

export function sortProducts(products: Product[]): Product[] {
  return [...products].sort(
    (a, b) => a.display_order - b.display_order || a.name.localeCompare(b.name, "id"),
  );
}

export function computeActiveQuotas(
  products: Product[],
  transactions: Transaction[],
  nik: string,
  at: Date = new Date(),
): QuotaInfo[] {
  return sortProducts(products.filter((p) => p.is_active)).map((product) =>
    computeProductQuota(product, transactions, nik, at),
  );
}

export function periodLabelFor(period: QuotaPeriod): string {
  return PERIOD_UNIT[period];
}
