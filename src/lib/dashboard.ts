import type { Product } from "./types";

export interface ProductTotal {
  product: Product;
  units: number;
  transactionCount: number;
  ruleLabel: string;
  resetLabel: string;
}

export interface TrendPoint {
  date: string;
  label: string;
  units: number;
  transactions: number;
}

export interface DashboardMetrics {
  todayActiveTransactions: number;
  todayVoidedTransactions: number;
  weekActiveTransactions: number;
  weekVoidedTransactions: number;
  weekUniqueCitizens: number;
  weekActiveUnits: number;
  productTotals: ProductTotal[];
  trend: TrendPoint[];
}
