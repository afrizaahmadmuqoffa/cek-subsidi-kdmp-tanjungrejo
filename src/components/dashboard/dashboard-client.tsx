"use client";

import {
  Ban,
  ChartColumn,
  FileDown,
  FileSpreadsheet,
  Loader2,
  Package,
  ReceiptText,
  ScanSearch,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeading } from "@/components/shared/page-heading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { useNow } from "@/hooks/use-now";
import type { DashboardMetrics, ProductTotal } from "@/lib/dashboard";
import { downloadReport, type ExportFormat } from "@/lib/export/download";
import { formatWibDateLong, getPeriodBounds } from "@/lib/wib";
import { cn } from "@/lib/utils";

const chartConfig = {
  units: {
    label: "Unit tersalurkan",
    color: "var(--chart-1)",
  },
} satisfies ChartConfig;

const DATE_LOCALE_OPTIONS = {
  timeZone: "Asia/Jakarta",
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
} as const;

export function DashboardClient({
  metrics,
  quickRowCount,
  weekStart,
  today,
}: {
  metrics: DashboardMetrics;
  quickRowCount: number;
  weekStart: string;
  today: string;
}) {
  const now = useNow(30_000);
  const [exporting, setExporting] = useState<ExportFormat | null>(null);

  const weekStartDate = getPeriodBounds("WEEKLY", now).start;
  const heading = (
    <PageHeading
      title="Ringkasan penyaluran"
      description="Pantau aktivitas loket hari ini dan penyaluran periode berjalan."
      actions={
        <>
          <Button asChild>
            <Link href="/cek-kuota">
              <ScanSearch aria-hidden="true" />
              Cek Kuota NIK
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/laporan">
              <FileSpreadsheet aria-hidden="true" />
              Buka Laporan
            </Link>
          </Button>
        </>
      }
    />
  );

  const trendTotal = metrics.trend.reduce((sum, point) => sum + point.units, 0);
  const todayLabel = new Intl.DateTimeFormat("id-ID", DATE_LOCALE_OPTIONS).format(now);
  const weekRangeLabel = `${formatWibDateLong(weekStartDate)} – ${formatWibDateLong(now)}`;
  const maxProductUnits = Math.max(1, ...metrics.productTotals.map((item) => item.units));

  async function handleExport(format: ExportFormat) {
    if (exporting || quickRowCount === 0) return;
    setExporting(format);
    const result = await downloadReport(format, { start: weekStart, end: today, status: "ALL" });
    setExporting(null);
    if (result.ok) {
      toast.success(
        `Laporan mingguan (${format === "csv" ? "CSV" : "Excel"}) berhasil diunduh.`,
      );
    } else {
      toast.error(result.error);
    }
  }

  const cards: Array<{
    title: string;
    value: number;
    hint: string;
    icon: LucideIcon;
    tone: string;
  }> = [
    {
      title: "Transaksi Aktif Hari Ini",
      value: metrics.todayActiveTransactions,
      hint: `${metrics.todayVoidedTransactions} transaksi void hari ini · ${todayLabel}`,
      icon: ReceiptText,
      tone: "bg-primary/10 text-primary",
    },
    {
      title: "Warga Unik Minggu Ini",
      value: metrics.weekUniqueCitizens,
      hint: "Warga berbeda yang dilayani sejak Senin (WIB).",
      icon: UsersRound,
      tone: "bg-success-bg text-success",
    },
    {
      title: "Total Unit Tersalurkan Minggu Ini",
      value: metrics.weekActiveUnits,
      hint: `${metrics.weekActiveTransactions} transaksi aktif dalam periode berjalan.`,
      icon: Package,
      tone: "bg-warning-bg text-warning",
    },
    {
      title: "Transaksi Void Minggu Ini",
      value: metrics.weekVoidedTransactions,
      hint: "Tidak dihitung sebagai penyaluran. Kuota sudah dikembalikan.",
      icon: Ban,
      tone: "bg-danger-bg text-danger",
    },
  ];

  return (
    <div className="space-y-6">
      {heading}

      <section aria-label="Metrik utama" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <article
            key={card.title}
            className="rounded-xl border border-border bg-card p-4 shadow-xs sm:p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-xs leading-snug font-semibold tracking-wide text-muted-foreground uppercase">
                {card.title}
              </h2>
              <span
                className={cn("grid size-9 shrink-0 place-items-center rounded-lg", card.tone)}
                aria-hidden="true"
              >
                <card.icon className="size-[18px]" />
              </span>
            </div>
            <p className="mt-3 text-3xl leading-none font-bold tracking-tight tabular-nums">
              {card.value.toLocaleString("id-ID")}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{card.hint}</p>
          </article>
        ))}
      </section>

      <div className="grid gap-4 xl:grid-cols-5">
        <section
          aria-labelledby="trend-heading"
          className="rounded-xl border border-border bg-card p-4 shadow-xs sm:p-5 xl:col-span-3"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 id="trend-heading" className="text-sm font-semibold">
                Tren Penyaluran 7 Hari Terakhir
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Total unit dari transaksi aktif per hari (WIB).
              </p>
            </div>
            <span className="inline-flex h-7 items-center rounded-lg bg-muted px-2.5 text-xs font-semibold tabular-nums">
              {trendTotal.toLocaleString("id-ID")} unit
            </span>
          </div>

          {trendTotal === 0 ? (
            <div className="mt-4">
              <EmptyState
                icon={ChartColumn}
                title="Belum ada penyaluran aktif"
                description="Transaksi aktif dalam 7 hari terakhir akan tampil sebagai grafik tren di sini."
                className="border-0 bg-transparent py-10"
              />
            </div>
          ) : (
            <>
              <p className="sr-only">
                Ringkasan unit tersalurkan per hari:{" "}
                {metrics.trend
                  .map((point) => `${point.label} sebanyak ${point.units} unit`)
                  .join("; ")}
                .
              </p>
              <div className="mt-4" aria-hidden="true">
                <ChartContainer config={chartConfig} className="aspect-auto h-64 w-full">
                  <BarChart data={metrics.trend} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
                    <CartesianGrid vertical={false} strokeDasharray="3 3" />
                    <XAxis
                      dataKey="label"
                      tickLine={false}
                      axisLine={false}
                      tickMargin={8}
                      fontSize={11}
                    />
                    <YAxis
                      allowDecimals={false}
                      tickLine={false}
                      axisLine={false}
                      fontSize={11}
                      width={44}
                    />
                    <ChartTooltip
                      cursor={{ fill: "var(--muted)", opacity: 0.6 }}
                      content={<ChartTooltipContent />}
                    />
                    <Bar
                      dataKey="units"
                      fill="var(--color-units)"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={44}
                    />
                  </BarChart>
                </ChartContainer>
              </div>
              <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-border pt-4 text-xs sm:grid-cols-4">
                {metrics.trend.map((point) => (
                  <li key={point.date} className="flex items-baseline justify-between gap-2">
                    <span className="text-muted-foreground">{point.label}</span>
                    <span className="font-semibold tabular-nums">{point.units} unit</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section
          aria-labelledby="product-total-heading"
          className="rounded-xl border border-border bg-card p-4 shadow-xs sm:p-5 xl:col-span-2"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="product-total-heading" className="text-sm font-semibold">
                Total Tersalurkan per Produk
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                Periode berjalan untuk masing-masing produk. Hanya transaksi aktif.
              </p>
            </div>
          </div>

          {metrics.productTotals.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                icon={Package}
                title="Belum ada produk aktif"
                description="Aktifkan atau tambahkan produk bersubsidi agar penyalurannya dapat dicatat dan dipantau."
                action={
                  <Button asChild variant="outline" size="sm" className="h-10">
                    <Link href="/produk">Kelola Produk</Link>
                  </Button>
                }
                className="border-0 bg-transparent py-8"
              />
            </div>
          ) : (
            <>
              {metrics.productTotals.every((item) => item.units === 0) ? (
                <p className="mt-4 rounded-lg bg-muted/60 px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
                  Belum ada penyaluran aktif pada periode berjalan. Angka akan terisi setelah
                  transaksi tersimpan di layar Cek Kuota.
                </p>
              ) : null}
              <ul className="mt-4 divide-y divide-border">
                {metrics.productTotals.map((item) => (
                  <ProductTotalRow
                    key={item.product.id}
                    item={item}
                    maxUnits={maxProductUnits}
                  />
                ))}
              </ul>
              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border pt-3 text-xs text-muted-foreground">
                <span>
                  Minggu ini: <span className="font-semibold text-foreground tabular-nums">{weekRangeLabel}</span>
                </span>
              </div>
            </>
          )}
        </section>
      </div>

      <section
        aria-labelledby="quick-export-heading"
        className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 shadow-xs sm:p-5 lg:flex-row lg:items-center lg:justify-between"
      >
        <div className="flex items-start gap-3.5">
          <span
            className="grid size-11 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"
            aria-hidden="true"
          >
            <FileSpreadsheet className="size-5" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="quick-export-heading" className="text-sm font-semibold">
                Ekspor Cepat Laporan Mingguan
              </h2>
              <Badge variant="secondary" className="h-5 rounded-md px-1.5 text-[10px] font-semibold">
                {weekStart} s.d. {today}
              </Badge>
            </div>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-muted-foreground">
              Unduh rekap penyaluran minggu berjalan (Senin–hari ini, WIB) untuk semua status
              transaksi. Untuk filter produk, petugas, atau rentang lain, gunakan halaman Laporan.
            </p>
            {quickRowCount === 0 ? (
              <p className="mt-1.5 text-xs font-medium text-warning">
                Belum ada transaksi pada minggu ini untuk diekspor.
              </p>
            ) : (
              <p className="mt-1.5 text-xs text-muted-foreground tabular-nums">
                {quickRowCount} baris siap diekspor · CSV (UTF-8) dan Excel (.xlsx).
              </p>
            )}
          </div>
        </div>
        <div className="flex shrink-0 flex-col gap-2 sm:flex-row lg:justify-end">
          <Button
            type="button"
            variant="outline"
            className="h-11 sm:h-10"
            disabled={exporting !== null || quickRowCount === 0}
            aria-busy={exporting === "csv"}
            onClick={() => void handleExport("csv")}
          >
            {exporting === "csv" ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : (
              <FileDown aria-hidden="true" />
            )}
            Export CSV
          </Button>
          <Button
            type="button"
            className="h-11 sm:h-10"
            disabled={exporting !== null || quickRowCount === 0}
            aria-busy={exporting === "xlsx"}
            onClick={() => void handleExport("xlsx")}
          >
            {exporting === "xlsx" ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : (
              <FileSpreadsheet aria-hidden="true" />
            )}
            Export Excel
          </Button>
        </div>
      </section>
    </div>
  );
}

function ProductTotalRow({ item, maxUnits }: { item: ProductTotal; maxUnits: number }) {
  const percent = Math.min(100, Math.round((item.units / maxUnits) * 100));
  return (
    <li className="py-3.5 first:pt-0 last:pb-0">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{item.product.name}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {item.ruleLabel} · {item.transactionCount} transaksi aktif
          </p>
        </div>
        <p className="shrink-0 text-right tabular-nums">
          <span className="text-lg leading-none font-bold">{item.units}</span>
          <span className="ml-1 text-xs font-medium text-muted-foreground">
            {item.product.unit}
          </span>
        </p>
      </div>
      <div
        className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-label={`Proporsi penyaluran ${item.product.name}`}
        aria-valuemin={0}
        aria-valuemax={maxUnits}
        aria-valuenow={item.units}
        aria-valuetext={`${item.units} ${item.product.unit} tersalurkan`}
      >
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-300"
          style={{ width: `${percent}%` }}
        />
      </div>
      <p className="mt-1.5 text-[11px] text-muted-foreground">Reset {item.resetLabel}</p>
    </li>
  );
}
