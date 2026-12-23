"use client";

import {
  Ban,
  CalendarDays,
  CheckCircle2,
  FileDown,
  FileSpreadsheet,
  Info,
  Loader2,
  Package,
  RotateCcw,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import {
  LaporanResultsSkeleton,
  LaporanSummarySkeleton,
} from "@/components/shared/data-skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeading } from "@/components/shared/page-heading";
import { Pagination } from "@/components/shared/pagination";
import { TransactionStatusBadge } from "@/components/shared/status-badges";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useQueryNavigation } from "@/hooks/use-query-navigation";
import { downloadReport, type ExportFormat } from "@/lib/export/download";
import { ROLE_LABEL } from "@/lib/labels";
import { formatNik } from "@/lib/nik";
import type { ReportFilters, ReportRow, ReportSummary } from "@/lib/reports";
import { LIMITS } from "@/lib/rules";
import type { Product, User } from "@/lib/types";
import {
  formatWibDateTime,
  getPeriodBounds,
  toWibDateString,
} from "@/lib/wib";

type StatusFilter = "ALL" | "ACTIVE" | "VOIDED";
type Preset = "today" | "week" | "month" | "custom";

const PAGE_SIZE = LIMITS.pageSize;
const ALL = "ALL";

function presetRange(preset: Exclude<Preset, "custom">, now: Date): { start: string; end: string } {
  const today = toWibDateString(now);
  if (preset === "today") return { start: today, end: today };
  if (preset === "week") {
    return { start: toWibDateString(getPeriodBounds("WEEKLY", now).start), end: today };
  }
  return { start: toWibDateString(getPeriodBounds("MONTHLY", now).start), end: today };
}

export function LaporanClient({
  filters,
  rows,
  summary,
  totalRows,
  page,
  productOptions,
  cashierOptions,
  errors,
  valid,
  hasAnyTransactions,
  preset,
}: {
  filters: ReportFilters;
  rows: ReportRow[];
  summary: ReportSummary;
  totalRows: number;
  page: number;
  productOptions: Product[];
  cashierOptions: User[];
  errors: Partial<Record<"start" | "end", string>>;
  valid: boolean;
  hasAnyTransactions: boolean;
  preset: Preset;
}) {
  const { isPending, pendingSource, navigate: navigateQuery } = useQueryNavigation();
  const [exporting, setExporting] = useState<ExportFormat | null>(null);

  function navigate(
    next: Partial<ReportFilters> & { page?: number; preset?: Preset },
    source = "filter",
  ) {
    const merged = { ...filters, ...next };
    const params = new URLSearchParams();
    params.set("start", merged.start);
    params.set("end", merged.end);
    if (merged.product_id) params.set("product", merged.product_id);
    if (merged.cashier_id) params.set("cashier", merged.cashier_id);
    if (merged.status && merged.status !== "ALL") params.set("status", merged.status);
    const p = next.page ?? 1;
    if (p > 1) params.set("page", String(p));
    if (next.preset && next.preset !== "custom") params.set("preset", next.preset);
    navigateQuery(`/laporan?${params.toString()}`, source);
  }

  function applyPreset(next: Exclude<Preset, "custom">) {
    navigate(
      { ...presetRange(next, new Date()), page: 1, preset: next },
      `preset-${next}`,
    );
  }

  const pendingPreset =
    isPending && pendingSource && pendingSource.startsWith("preset-")
      ? pendingSource.slice("preset-".length)
      : null;
  const paginationPending: "prev" | "next" | "all" | null = !isPending
    ? null
    : pendingSource === "prev" || pendingSource === "next"
      ? pendingSource
      : "all";

  async function handleExport(format: ExportFormat) {
    if (exporting || isPending || !valid || totalRows === 0) return;
    setExporting(format);
    const result = await downloadReport(format, filters);
    setExporting(null);
    if (result.ok) {
      toast.success(
        `Laporan ${format === "csv" ? "CSV" : "Excel"} berhasil diunduh (${result.count} baris).`,
      );
    } else {
      toast.error(result.error);
    }
  }

  const heading = (
    <PageHeading
      title="Laporan penyaluran subsidi"
      description="Susun laporan penyaluran berdasarkan rentang tanggal, produk, petugas, dan status transaksi. Unduh dalam CSV atau Excel untuk arsip koperasi."
    />
  );

  const exportDisabled = exporting !== null || isPending || !valid || totalRows === 0;
  const currentPreset = preset !== "custom" ? preset : null;

  return (
    <div className="space-y-6">
      {heading}

      <section
        aria-label="Filter dan ekspor laporan"
        className="rounded-xl border border-border bg-card p-4 shadow-xs sm:p-5"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h2 className="text-sm font-semibold">Filter laporan</h2>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              Ringkasan dan file ekspor mengikuti filter di bawah. Transaksi batal (VOID) tetap
              tampil di detail, tetapi tidak dihitung dalam metrik penyaluran.
            </p>
          </div>
          <div className="flex shrink-0 flex-col gap-2">
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="outline"
                className="h-11 sm:h-10"
                disabled={exportDisabled}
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
                disabled={exportDisabled}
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
            <p className="text-xs leading-relaxed text-muted-foreground lg:max-w-64 lg:text-right">
              {!valid
                ? "Perbaiki rentang tanggal untuk mengaktifkan ekspor."
                : totalRows === 0
                  ? "Ekspor nonaktif karena tidak ada baris sesuai filter."
                  : `Ekspor mencakup seluruh ${totalRows} baris sesuai filter.`}
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-border pt-4">
          <span className="mr-1 text-xs font-medium text-muted-foreground">Periode cepat:</span>
          <PresetButton
            active={currentPreset === "today"}
            pending={pendingPreset === "today"}
            disabled={isPending}
            onClick={() => applyPreset("today")}
          >
            Hari Ini
          </PresetButton>
          <PresetButton
            active={currentPreset === "week"}
            pending={pendingPreset === "week"}
            disabled={isPending}
            onClick={() => applyPreset("week")}
          >
            Minggu Ini
          </PresetButton>
          <PresetButton
            active={currentPreset === "month"}
            pending={pendingPreset === "month"}
            disabled={isPending}
            onClick={() => applyPreset("month")}
          >
            Bulan Ini
          </PresetButton>
          {preset === "custom" ? (
            <span className="ml-1 text-xs font-medium text-muted-foreground">· Rentang kustom</span>
          ) : null}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          <div className="grid gap-1.5">
            <Label htmlFor="lap-start">Tanggal mulai</Label>
            <Input
              id="lap-start"
              type="date"
              value={filters.start}
              onChange={(event) =>
                navigate({ start: event.target.value, page: 1, preset: "custom" })
              }
              aria-invalid={Boolean(errors.start)}
              aria-describedby={errors.start ? "lap-start-error" : undefined}
              className="h-11 tabular-nums sm:h-10"
            />
            {errors.start ? (
              <p id="lap-start-error" role="alert" className="text-xs font-medium text-danger">
                {errors.start}
              </p>
            ) : null}
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="lap-end">Tanggal selesai</Label>
            <Input
              id="lap-end"
              type="date"
              value={filters.end}
              onChange={(event) =>
                navigate({ end: event.target.value, page: 1, preset: "custom" })
              }
              aria-invalid={Boolean(errors.end)}
              aria-describedby={errors.end ? "lap-end-error" : undefined}
              className="h-11 tabular-nums sm:h-10"
            />
            {errors.end ? (
              <p id="lap-end-error" role="alert" className="text-xs font-medium text-danger">
                {errors.end}
              </p>
            ) : null}
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="lap-product">Produk</Label>
            <Select
              value={filters.product_id || ALL}
              onValueChange={(value) =>
                navigate({ product_id: value === ALL ? "" : value, page: 1, preset: "custom" })
              }
            >
              <SelectTrigger id="lap-product" className="h-11 w-full sm:h-10">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>Semua produk</SelectItem>
                {productOptions.map((product) => (
                  <SelectItem key={product.id} value={product.id}>
                    {product.name}
                    {product.is_active ? "" : " (Nonaktif)"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="lap-cashier">Petugas</Label>
            <Select
              value={filters.cashier_id || ALL}
              onValueChange={(value) =>
                navigate({ cashier_id: value === ALL ? "" : value, page: 1, preset: "custom" })
              }
            >
              <SelectTrigger id="lap-cashier" className="h-11 w-full sm:h-10">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>Semua petugas</SelectItem>
                {cashierOptions.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.full_name} ({ROLE_LABEL[item.role]})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="lap-status">Status transaksi</Label>
            <Select
              value={filters.status ?? "ALL"}
              onValueChange={(value) =>
                navigate({
                  status: value as StatusFilter,
                  page: 1,
                  preset: "custom",
                })
              }
            >
              <SelectTrigger id="lap-status" className="h-11 w-full sm:h-10">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua status</SelectItem>
                <SelectItem value="ACTIVE">Aktif</SelectItem>
                <SelectItem value="VOIDED">Dibatalkan</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <p className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-muted-foreground">
          <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          <span>
            Tanggal mengikuti WIB (UTC+7). Rentang laporan maksimal {LIMITS.reportMaxDays} hari per
            unduhan; pecah menjadi beberapa periode untuk rentang lebih panjang.
          </span>
        </p>
      </section>

      {isPending ? (
        <LaporanSummarySkeleton />
      ) : (
        <section aria-label="Ringkasan laporan" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            icon={<CheckCircle2 className="size-[18px]" aria-hidden="true" />}
            tone="bg-success-bg text-success"
            label="Transaksi Aktif"
            value={summary.activeTransactions}
            hint="Transaksi berstatus ACTIVE sesuai filter."
          />
          <SummaryCard
            icon={<Ban className="size-[18px]" aria-hidden="true" />}
            tone="bg-danger-bg text-danger"
            label="Transaksi Void"
            value={summary.voidedTransactions}
            hint="Tidak dihitung ke total unit dan warga unik."
          />
          <SummaryCard
            icon={<Package className="size-[18px]" aria-hidden="true" />}
            tone="bg-primary/10 text-primary"
            label="Unit Tersalurkan"
            value={summary.activeUnits}
            hint="Jumlah kuantitas dari transaksi aktif."
          />
          <SummaryCard
            icon={<UsersRound className="size-[18px]" aria-hidden="true" />}
            tone="bg-warning-bg text-warning"
            label="Warga Unik"
            value={summary.uniqueCitizens}
            hint="Warga berbeda dengan transaksi aktif."
          />
        </section>
      )}

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 sm:px-5">
          <div>
            <h2 className="text-sm font-semibold">Detail baris laporan</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Satu baris mewakili satu item produk dalam transaksi.
            </p>
          </div>
          {isPending ? (
            <Skeleton className="h-3 w-28" />
          ) : (
            <p className="text-xs text-muted-foreground tabular-nums">
              {totalRows} baris sesuai filter
            </p>
          )}
        </div>

        {isPending ? (
          <LaporanResultsSkeleton />
        ) : rows.length === 0 ? (
          <div className="p-4 sm:p-6">
            {!valid ? (
              <EmptyState
                icon={CalendarDays}
                title="Rentang tanggal belum valid"
                description="Periksa kembali tanggal mulai dan tanggal selesai. Rentang maksimal 366 hari dan tanggal selesai tidak boleh lebih awal."
                className="border-0 bg-transparent py-8"
              />
            ) : (
              <EmptyState
                icon={FileSpreadsheet}
                title="Tidak ada data laporan"
                description={
                  hasAnyTransactions
                    ? "Belum ada transaksi yang cocok pada rentang tanggal dan filter yang dipilih. Longgarkan filter atau kembali ke periode minggu ini."
                    : "Belum ada transaksi tercatat sehingga laporan belum dapat disusun. Catat penyaluran dari layar Cek Kuota terlebih dahulu."
                }
                action={
                  hasAnyTransactions ? (
                    <Button type="button" variant="outline" onClick={() => applyPreset("week")}>
                      <RotateCcw aria-hidden="true" />
                      Kembalikan ke Minggu Ini
                    </Button>
                  ) : (
                    <Button asChild>
                      <Link href="/cek-kuota">Buka Cek Kuota</Link>
                    </Button>
                  )
                }
                className="border-0 bg-transparent py-8"
              />
            )}
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[1120px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50 text-xs text-muted-foreground">
                    <th scope="col" className="py-2.5 pr-3 pl-5 font-semibold">Waktu Transaksi (WIB)</th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">Kode Transaksi</th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">NIK</th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">Nama Warga</th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">Nama Produk</th>
                    <th scope="col" className="px-3 py-2.5 text-right font-semibold">Jumlah</th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">Satuan</th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">Petugas</th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">Status</th>
                    <th scope="col" className="py-2.5 pr-5 pl-3 font-semibold">Alasan Void</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rows.map((row, index) => (
                    <tr
                      key={`${row.transaction_code}-${row.product_name}-${index}`}
                      className="align-top transition-colors hover:bg-muted/35"
                    >
                      <td className="py-3 pr-3 pl-5 text-xs whitespace-nowrap tabular-nums">
                        {formatWibDateTime(row.created_at)}
                      </td>
                      <td className="px-3 py-3 text-xs font-semibold whitespace-nowrap tabular-nums">
                        {row.transaction_code}
                      </td>
                      <td className="px-3 py-3 text-xs whitespace-nowrap tabular-nums">
                        {formatNik(row.nik)}
                      </td>
                      <td className="px-3 py-3 text-[13px] font-medium">{row.citizen_name}</td>
                      <td className="px-3 py-3 text-[13px]">{row.product_name}</td>
                      <td className="px-3 py-3 text-right text-[13px] font-semibold tabular-nums">
                        {row.quantity}
                      </td>
                      <td className="px-3 py-3 text-[13px] text-muted-foreground">{row.unit}</td>
                      <td className="px-3 py-3 text-[13px] whitespace-nowrap">{row.cashier_name}</td>
                      <td className="px-3 py-3">
                        <TransactionStatusBadge status={row.status} />
                      </td>
                      <td className="max-w-56 py-3 pr-5 pl-3 text-xs leading-relaxed text-muted-foreground">
                        {row.status === "VOIDED" ? (
                          <span className="line-clamp-2" title={row.void_reason}>
                            {row.void_reason || "—"}
                          </span>
                        ) : (
                          <span aria-label="Tidak ada">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-border md:hidden">
              {rows.map((row, index) => (
                <li key={`${row.transaction_code}-${row.product_name}-${index}`} className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold tracking-wide tabular-nums">
                      {row.transaction_code}
                    </span>
                    <TransactionStatusBadge status={row.status} />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                    {formatWibDateTime(row.created_at)}
                  </p>

                  <div className="mt-3">
                    <p className="text-sm font-semibold">{row.citizen_name}</p>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      NIK {formatNik(row.nik)}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-3 rounded-lg bg-muted/70 px-3 py-2">
                    <span className="text-sm font-medium">{row.product_name}</span>
                    <span className="shrink-0 text-xs font-semibold tabular-nums">
                      {row.quantity} {row.unit}
                    </span>
                  </div>

                  <p className="mt-2.5 text-xs text-muted-foreground">
                    Petugas: <span className="font-medium text-foreground">{row.cashier_name}</span>
                  </p>

                  {row.status === "VOIDED" ? (
                    <p className="mt-2.5 rounded-lg bg-danger-bg px-3 py-2 text-xs leading-relaxed text-danger">
                      <span className="font-semibold">Alasan void:</span>{" "}
                      {row.void_reason || "—"}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          </>
        )}

        {rows.length > 0 ? (
          <Pagination
            page={page}
            pageSize={PAGE_SIZE}
            total={totalRows}
            onPageChange={(next) =>
              navigate({ page: next }, next < page ? "prev" : "next")
            }
            itemLabel="baris"
            pending={paginationPending}
          />
        ) : null}
      </div>
    </div>
  );
}

function PresetButton({
  active,
  pending,
  disabled,
  onClick,
  children,
}: {
  active: boolean;
  pending: boolean;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={onClick}
      disabled={disabled}
      aria-busy={pending}
      aria-pressed={active}
      className={
        active
          ? "border-primary/40 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary"
          : "h-9"
      }
    >
      {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
      {children}
    </Button>
  );
}

function SummaryCard({
  icon,
  tone,
  label,
  value,
  hint,
}: {
  icon: ReactNode;
  tone: string;
  label: string;
  value: number;
  hint: string;
}) {
  return (
    <article className="rounded-xl border border-border bg-card p-4 shadow-xs">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-xs leading-snug font-semibold tracking-wide text-muted-foreground uppercase">
          {label}
        </h3>
        <span
          className={`grid size-9 shrink-0 place-items-center rounded-lg ${tone}`}
          aria-hidden="true"
        >
          {icon}
        </span>
      </div>
      <p className="mt-3 text-2xl leading-none font-bold tracking-tight tabular-nums">
        {value.toLocaleString("id-ID")}
      </p>
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{hint}</p>
    </article>
  );
}
