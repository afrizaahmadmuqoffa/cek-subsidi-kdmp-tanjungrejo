import { queryRows } from "@/lib/db";
import { quotaRuleLabel, sortProducts } from "@/lib/quota";
import type { DashboardMetrics, ProductTotal, TrendPoint } from "@/lib/dashboard";
import { mapProduct, type ProductRow } from "@/lib/queries/shared";
import type { Product, QuotaPeriod } from "@/lib/types";
import {
  DAY_MS,
  formatWibChartDay,
  formatWibDateLong,
  getPeriodBounds,
  isWithinBounds,
  startOfWibDay,
  toWibDateString,
  type PeriodBounds,
} from "@/lib/wib";

interface UsageRow {
  product_id: string;
  transaction_id: string;
  quantity: number;
  created_at: Date | string;
}

export async function getDashboardMetrics(): Promise<DashboardMetrics> {
  const nowRows = await queryRows<{ now: Date }>("SELECT NOW() AS now");
  const now = new Date(nowRows[0].now);
  const day = getPeriodBounds("DAILY", now);
  const week = getPeriodBounds("WEEKLY", now);

  const todayRows = await queryRows<{ status: "ACTIVE" | "VOIDED"; count: number }>(
    "SELECT status, COUNT(*)::int AS count FROM transactions WHERE created_at >= $1 AND created_at < $2 GROUP BY status",
    [day.start, day.end],
  );
  let todayActiveTransactions = 0;
  let todayVoidedTransactions = 0;
  for (const row of todayRows) {
    if (row.status === "ACTIVE") todayActiveTransactions = Number(row.count);
    else todayVoidedTransactions = Number(row.count);
  }

  const weekRows = await queryRows<{
    active_transactions: number;
    voided_transactions: number;
    unique_citizens: number;
    active_units: number;
  }>(
    `SELECT
       COUNT(DISTINCT t.id) FILTER (WHERE t.status = 'ACTIVE')::int AS active_transactions,
       COUNT(DISTINCT t.id) FILTER (WHERE t.status = 'VOIDED')::int AS voided_transactions,
       COUNT(DISTINCT t.citizen_nik) FILTER (WHERE t.status = 'ACTIVE')::int AS unique_citizens,
       COALESCE(SUM(ti.quantity) FILTER (WHERE t.status = 'ACTIVE'), 0)::int AS active_units
     FROM transactions t
     LEFT JOIN transaction_items ti ON ti.transaction_id = t.id
     WHERE t.created_at >= $1 AND t.created_at < $2`,
    [week.start, week.end],
  );
  const weekData = weekRows[0];

  const productRows = await queryRows<ProductRow>(
    "SELECT * FROM products WHERE is_active = TRUE ORDER BY display_order ASC, name ASC",
  );
  const products = productRows.map(mapProduct);
  const bounds: Record<QuotaPeriod, PeriodBounds> = {
    DAILY: getPeriodBounds("DAILY", now),
    WEEKLY: getPeriodBounds("WEEKLY", now),
    MONTHLY: getPeriodBounds("MONTHLY", now),
  };
  const todayStart = startOfWibDay(now).getTime();
  const trendStart = new Date(todayStart - 6 * DAY_MS);
  const starts = products.map((p) => bounds[p.period_type].start.getTime());
  const queryStart = products.length
    ? new Date(Math.min(todayStart - 6 * DAY_MS, ...starts))
    : trendStart;

  const usageRows = await queryRows<UsageRow>(
    `SELECT ti.product_id, ti.transaction_id, ti.quantity, t.created_at
     FROM transaction_items ti
     JOIN transactions t ON t.id = ti.transaction_id
     WHERE t.status = 'ACTIVE' AND t.created_at >= $1`,
    [queryStart],
  );

  const productTotals: ProductTotal[] = sortProducts(products).map((product) => {
    const period = bounds[product.period_type];
    let units = 0;
    const txIds = new Set<string>();
    for (const row of usageRows) {
      if (row.product_id !== product.id || !isWithinBounds(row.created_at, period)) continue;
      units += Number(row.quantity);
      txIds.add(row.transaction_id);
    }
    return {
      product: product as Product,
      units,
      transactionCount: txIds.size,
      ruleLabel: quotaRuleLabel(product),
      resetLabel: formatWibDateLong(period.resetAt, { weekday: true }),
    };
  });

  const trend: TrendPoint[] = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const startMs = todayStart - offset * DAY_MS;
    const endMs = startMs + DAY_MS;
    let units = 0;
    const txIds = new Set<string>();
    for (const row of usageRows) {
      const created = new Date(row.created_at).getTime();
      if (created < startMs || created >= endMs) continue;
      units += Number(row.quantity);
      txIds.add(row.transaction_id);
    }
    const date = new Date(startMs);
    trend.push({
      date: toWibDateString(date),
      label: formatWibChartDay(date),
      units,
      transactions: txIds.size,
    });
  }

  return {
    todayActiveTransactions,
    todayVoidedTransactions,
    weekActiveTransactions: Number(weekData?.active_transactions ?? 0),
    weekVoidedTransactions: Number(weekData?.voided_transactions ?? 0),
    weekUniqueCitizens: Number(weekData?.unique_citizens ?? 0),
    weekActiveUnits: Number(weekData?.active_units ?? 0),
    productTotals,
    trend,
  };
}
