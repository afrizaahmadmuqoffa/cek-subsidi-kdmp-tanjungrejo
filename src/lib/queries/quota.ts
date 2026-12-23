import { queryRows, withDb, type DbClient } from "@/lib/db";
import {
  formatWibDateLong,
  getPeriodBounds,
  isWithinBounds,
  type PeriodBounds,
} from "@/lib/wib";
import {
  quotaRuleLabel,
  quotaStatusFor,
  sortProducts,
  type QuotaInfo,
} from "@/lib/quota";
import type { Citizen, Product, QuotaPeriod } from "@/lib/types";
import { mapCitizen, mapProduct, type CitizenRow, type ProductRow } from "./shared";

interface UsageRow {
  product_id: string;
  quantity: number;
  created_at: Date | string;
}

export interface QuotaOverview {
  citizen: Citizen | null;
  lastTransactionAt: string | null;
  quotas: QuotaInfo[];
}

function periodBoundsMap(at: Date): Record<QuotaPeriod, PeriodBounds> {
  return {
    DAILY: getPeriodBounds("DAILY", at),
    WEEKLY: getPeriodBounds("WEEKLY", at),
    MONTHLY: getPeriodBounds("MONTHLY", at),
  };
}

export function buildQuotaInfos(
  products: Product[],
  usage: UsageRow[],
  bounds: Record<QuotaPeriod, PeriodBounds>,
): QuotaInfo[] {
  const byId = new Map(products.map((p) => [p.id, p]));
  const used = new Map<string, number>();
  for (const row of usage) {
    const product = byId.get(row.product_id);
    if (!product) continue;
    if (!isWithinBounds(row.created_at, bounds[product.period_type])) continue;
    used.set(product.id, (used.get(product.id) ?? 0) + Number(row.quantity));
  }
  return sortProducts(products).map((product) => {
    const usedValue = used.get(product.id) ?? 0;
    const remaining = Math.max(0, product.max_quota - usedValue);
    const period = bounds[product.period_type];
    return {
      product,
      used: usedValue,
      remaining,
      status: quotaStatusFor(product.max_quota, remaining),
      bounds: period,
      ruleLabel: quotaRuleLabel(product),
      resetLabel: formatWibDateLong(period.resetAt, { weekday: true }),
    };
  });
}

export async function fetchQuotaOverview(
  client: DbClient,
  nik: string,
  at: Date,
): Promise<QuotaOverview> {
  const productRows = await client.query<ProductRow>(
    "SELECT * FROM products WHERE is_active = TRUE ORDER BY display_order ASC, name ASC",
  );
  const citizenRows = await client.query<CitizenRow>(
    "SELECT * FROM citizens WHERE nik = $1 LIMIT 1",
    [nik],
  );
  const lastRows = await client.query<{ last_at: Date | null }>(
    "SELECT MAX(created_at) AS last_at FROM transactions WHERE citizen_nik = $1",
    [nik],
  );
  const products = productRows.rows.map(mapProduct);
  const bounds = periodBoundsMap(at);
  const starts = products.map((p) => bounds[p.period_type].start.getTime());
  const usageRows = products.length
    ? await client.query<UsageRow>(
        `SELECT ti.product_id, ti.quantity, t.created_at
         FROM transaction_items ti
         JOIN transactions t ON t.id = ti.transaction_id
         WHERE t.citizen_nik = $1 AND t.status = 'ACTIVE' AND t.created_at >= $2`,
        [nik, new Date(Math.min(...starts))],
      )
    : { rows: [] as UsageRow[] };

  return {
    citizen: citizenRows.rows[0] ? mapCitizen(citizenRows.rows[0]) : null,
    lastTransactionAt: lastRows.rows[0]?.last_at
      ? new Date(lastRows.rows[0].last_at).toISOString()
      : null,
    quotas: buildQuotaInfos(products, usageRows.rows, bounds),
  };
}

export async function getQuotaOverview(nik: string): Promise<QuotaOverview> {
  return withDb(async (client) => {
    const nowResult = await client.query<{ now: Date }>("SELECT NOW() AS now");
    return fetchQuotaOverview(client, nik, new Date(nowResult.rows[0].now));
  });
}

export async function getActiveProductCount(): Promise<number> {
  const rows = await queryRows<{ count: number }>(
    "SELECT COUNT(*)::int AS count FROM products WHERE is_active = TRUE",
  );
  return Number(rows[0]?.count ?? 0);
}
