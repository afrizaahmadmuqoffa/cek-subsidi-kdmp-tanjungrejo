import type { Metadata } from "next";
import { DashboardClient } from "@/components/dashboard/dashboard-client";
import { requireAdmin } from "@/lib/auth/session";
import { getDashboardMetrics } from "@/lib/queries/dashboard";
import { getReportPage } from "@/lib/queries/reports";
import { getPeriodBounds, toWibDateString } from "@/lib/wib";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default async function DashboardPage() {
  await requireAdmin();
  const now = new Date();
  const weekStart = toWibDateString(getPeriodBounds("WEEKLY", now).start);
  const today = toWibDateString(now);
  const [metrics, report] = await Promise.all([
    getDashboardMetrics(),
    getReportPage({ start: weekStart, end: today, status: "ALL" }, 1),
  ]);
  return (
    <DashboardClient
      metrics={metrics}
      quickRowCount={report.totalRows}
      weekStart={weekStart}
      today={today}
    />
  );
}
