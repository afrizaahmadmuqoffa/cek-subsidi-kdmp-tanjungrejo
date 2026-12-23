import type { Metadata } from "next";
import { LaporanClient } from "@/components/laporan/laporan-client";
import { requireAdmin } from "@/lib/auth/session";
import { queryRows } from "@/lib/db";
import { listProducts } from "@/lib/queries/products";
import { parsePageNumber } from "@/lib/queries/shared";
import { getReportPage } from "@/lib/queries/reports";
import { listAllUsers } from "@/lib/queries/users";
import type { ReportFilters, ReportSummary } from "@/lib/reports";
import { reportFilterSchema } from "@/lib/validators";
import { getPeriodBounds, toWibDateString } from "@/lib/wib";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Laporan",
};

const EMPTY_SUMMARY: ReportSummary = {
  activeTransactions: 0,
  voidedTransactions: 0,
  activeUnits: 0,
  uniqueCitizens: 0,
  totalRows: 0,
};

export default async function LaporanPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const now = new Date();
  const hasParams = Boolean(params.start || params.end);
  const raw: ReportFilters = {
    start: typeof params.start === "string" ? params.start : toWibDateString(getPeriodBounds("WEEKLY", now).start),
    end: typeof params.end === "string" ? params.end : toWibDateString(now),
    product_id: typeof params.product === "string" ? params.product : "",
    cashier_id: typeof params.cashier === "string" ? params.cashier : "",
    status:
      params.status === "ACTIVE" || params.status === "VOIDED" ? params.status : "ALL",
  };
  const parsed = reportFilterSchema.safeParse(raw);
  const errors: Partial<Record<"start" | "end", string>> = {};
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0]);
      if ((key === "start" || key === "end") && !errors[key]) errors[key] = issue.message;
    }
  }
  const filters = parsed.success ? parsed.data : raw;
  const page = parsePageNumber(params.page);
  const [report, products, cashiers, existsRows] = await Promise.all([
    parsed.success ? getReportPage(parsed.data, page) : Promise.resolve(null),
    listProducts(),
    listAllUsers(),
    queryRows<{ has_rows: boolean }>("SELECT EXISTS(SELECT 1 FROM transactions) AS has_rows"),
  ]);
  const preset = !hasParams
    ? "week"
    : params.preset === "today" || params.preset === "week" || params.preset === "month"
      ? params.preset
      : "custom";
  return (
    <LaporanClient
      filters={filters}
      rows={report?.rows ?? []}
      summary={report?.summary ?? EMPTY_SUMMARY}
      totalRows={report?.totalRows ?? 0}
      page={report?.page ?? 1}
      productOptions={products}
      cashierOptions={cashiers}
      errors={errors}
      valid={parsed.success}
      hasAnyTransactions={Boolean(existsRows[0]?.has_rows)}
      preset={preset}
    />
  );
}
