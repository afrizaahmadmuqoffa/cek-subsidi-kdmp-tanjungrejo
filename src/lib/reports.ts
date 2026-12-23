import type { TransactionStatus } from "./types";

export type ReportStatusFilter = "ALL" | "ACTIVE" | "VOIDED";

export interface ReportFilters {
  start: string;
  end: string;
  product_id?: string;
  cashier_id?: string;
  status?: ReportStatusFilter;
}

export interface ReportRow {
  created_at: string;
  transaction_code: string;
  nik: string;
  citizen_name: string;
  product_name: string;
  quantity: number;
  unit: string;
  cashier_name: string;
  status: TransactionStatus;
  void_reason: string;
}

export interface ReportSummary {
  activeTransactions: number;
  voidedTransactions: number;
  activeUnits: number;
  uniqueCitizens: number;
  totalRows: number;
}
