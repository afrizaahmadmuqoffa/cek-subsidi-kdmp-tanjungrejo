"use client";

import {
  Ban,
  CircleAlert,
  Clock,
  Eye,
  Loader2,
  Lock,
  ReceiptText,
  RotateCcw,
  ScanSearch,
  Search,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { TransaksiResultsSkeleton } from "@/components/shared/data-skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeading } from "@/components/shared/page-heading";
import { Pagination } from "@/components/shared/pagination";
import { TransactionStatusBadge } from "@/components/shared/status-badges";
import { VoidTransactionDialog } from "@/components/transaksi/void-transaction-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { useNow } from "@/hooks/use-now";
import { useQueryNavigation } from "@/hooks/use-query-navigation";
import { ROLE_LABEL } from "@/lib/labels";
import type { TransactionFilters } from "@/lib/queries/transactions";
import { canVoidTransaction, LIMITS } from "@/lib/rules";
import type { Product, SessionUser, Transaction, TransactionItem, User } from "@/lib/types";
import {
  formatWibDateShort,
  formatWibDateTime,
  formatWibTime,
  parseDateParam,
  parseWibDateEndExclusive,
} from "@/lib/wib";
import { formatNik } from "@/lib/nik";

type StatusFilter = "ALL" | "ACTIVE" | "VOIDED";

interface Filters {
  search: string;
  status: StatusFilter;
  productId: string;
  cashierId: string;
  start: string;
  end: string;
}

const EMPTY_FILTERS: Filters = {
  search: "",
  status: "ALL",
  productId: "",
  cashierId: "",
  start: "",
  end: "",
};

const PAGE_SIZE = LIMITS.pageSize;
const ALL = "ALL";

export function TransaksiClient({
  user,
  rows,
  total,
  page,
  filters: initialFilters,
  productOptions,
  cashierOptions,
  citizenNames,
  hasAnyTransactions,
}: {
  user: SessionUser;
  rows: Transaction[];
  total: number;
  page: number;
  filters: TransactionFilters;
  productOptions: Product[];
  cashierOptions: User[];
  citizenNames: Record<string, string>;
  hasAnyTransactions: boolean;
}) {
  const { isPending, pendingSource, navigate: navigateQuery } = useQueryNavigation();
  const now = useNow(15_000);
  const [filters, setFilters] = useState<Filters>(() => ({
    search: initialFilters.search ?? "",
    status: initialFilters.status ?? "ALL",
    productId: initialFilters.product_id ?? "",
    cashierId: initialFilters.cashier_id ?? "",
    start: initialFilters.start ?? "",
    end: initialFilters.end ?? "",
  }));
  const [detailId, setDetailId] = useState<string | null>(null);
  const [voidTargetId, setVoidTargetId] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  const citizenByNik = useMemo(() => new Map(Object.entries(citizenNames)), [citizenNames]);
  const userById = useMemo(() => new Map(cashierOptions.map((u) => [u.id, u])), [cashierOptions]);

  const rangeError = useMemo(() => {
    const start = filters.start ? parseDateParam(filters.start) : null;
    const end = filters.end ? parseWibDateEndExclusive(filters.end) : null;
    if (filters.start && !start) return "Tanggal mulai tidak valid.";
    if (filters.end && !end) return "Tanggal selesai tidak valid.";
    if (start && end && start.getTime() >= end.getTime()) {
      return "Tanggal selesai tidak boleh lebih awal dari tanggal mulai.";
    }
    return null;
  }, [filters.start, filters.end]);

  const hasActiveFilters =
    filters.search.trim() !== "" ||
    filters.status !== "ALL" ||
    filters.productId !== "" ||
    filters.cashierId !== "" ||
    filters.start !== "" ||
    filters.end !== "";

  const currentPage = page;
  const paged = rows;
  const detailTrx = detailId ? rows.find((t) => t.id === detailId) ?? null : null;
  const voidTarget = voidTargetId ? rows.find((t) => t.id === voidTargetId) ?? null : null;

  function navigate(
    next: Partial<Filters>,
    nextPage = 1,
    options?: { debounce?: boolean; source?: string },
  ) {
    const merged = { ...filters, ...next };
    const source = options?.source ?? "filter";
    const apply = () => {
      const params = new URLSearchParams();
      if (merged.search.trim()) params.set("q", merged.search.trim());
      if (merged.status !== "ALL") params.set("status", merged.status);
      if (merged.productId) params.set("product", merged.productId);
      if (merged.cashierId) params.set("cashier", merged.cashierId);
      if (merged.start) params.set("start", merged.start);
      if (merged.end) params.set("end", merged.end);
      if (nextPage > 1) params.set("page", String(nextPage));
      const query = params.toString();
      navigateQuery(query ? `/transaksi?${query}` : "/transaksi", source);
    };
    if (options?.debounce) {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(apply, 300);
    } else {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      apply();
    }
  }

  function updateFilter<K extends keyof Filters>(key: K, value: Filters[K]) {
    setFilters((previous) => ({ ...previous, [key]: value }));
    navigate(
      { [key]: value },
      1,
      { debounce: key === "search", source: key === "search" ? "search" : "filter" },
    );
  }

  function resetFilters() {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setFilters(EMPTY_FILTERS);
    navigateQuery("/transaksi", "reset");
  }

  const pendingReset = isPending && pendingSource === "reset";
  const paginationPending: "prev" | "next" | "all" | null = !isPending
    ? null
    : pendingSource === "prev" || pendingSource === "next"
      ? pendingSource
      : "all";

  function openVoid(trx: Transaction) {
    setDetailId(null);
    window.setTimeout(() => setVoidTargetId(trx.id), 140);
  }

  const heading = (
    <PageHeading
      title="Riwayat transaksi penyaluran"
      description="Telusuri transaksi yang tercatat di loket dan periksa detail item."
      actions={
        <Button asChild variant="outline">
          <Link href="/cek-kuota">
            <ScanSearch aria-hidden="true" />
            Cek Kuota
          </Link>
        </Button>
      }
    />
  );

  const detailEligibility = detailTrx
    ? canVoidTransaction(user, detailTrx, now)
    : null;
  const detailCitizenName = detailTrx
    ? citizenByNik.get(detailTrx.citizen_nik) ?? "Warga tidak ditemukan"
    : undefined;
  const detailCashier = detailTrx ? userById.get(detailTrx.created_by) : undefined;
  const detailVoider =
    detailTrx?.voided_by && detailTrx.voided_by ? userById.get(detailTrx.voided_by) : undefined;
  const detailTotalQuantity = detailTrx
    ? detailTrx.items.reduce((sum, item) => sum + item.quantity, 0)
    : 0;
  const databaseEmpty = !hasAnyTransactions;
  const todayLabel = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(now);

  return (
    <div className="space-y-6">
      {heading}

      <section
        aria-label="Filter transaksi"
        className="rounded-xl border border-border bg-card p-4 shadow-xs sm:p-5"
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="grid gap-1.5">
            <Label htmlFor="filter-search">Cari transaksi</Label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="filter-search"
                type="search"
                placeholder="Kode, NIK, nama warga, produk"
                value={filters.search}
                onChange={(event) => updateFilter("search", event.target.value)}
                className="h-11 pl-9 sm:h-10"
              />
            </div>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="filter-status">Status</Label>
            <Select
              value={filters.status}
              onValueChange={(value) => updateFilter("status", value as StatusFilter)}
            >
              <SelectTrigger id="filter-status" className="h-11 w-full sm:h-10">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua status</SelectItem>
                <SelectItem value="ACTIVE">Aktif</SelectItem>
                <SelectItem value="VOIDED">Dibatalkan</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="filter-product">Produk</Label>
            <Select
              value={filters.productId || ALL}
              onValueChange={(value) => updateFilter("productId", value === ALL ? "" : value)}
            >
              <SelectTrigger id="filter-product" className="h-11 w-full sm:h-10">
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
            <Label htmlFor="filter-cashier">Petugas</Label>
            <Select
              value={filters.cashierId || ALL}
              onValueChange={(value) => updateFilter("cashierId", value === ALL ? "" : value)}
            >
              <SelectTrigger id="filter-cashier" className="h-11 w-full sm:h-10">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>Semua petugas</SelectItem>
                {cashierOptions.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.full_name} ({ROLE_LABEL[item.role]})
                    {item.is_active ? "" : " — Nonaktif"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
          <div className="grid flex-1 gap-1.5 sm:max-w-52">
            <Label htmlFor="filter-start">Dari tanggal</Label>
            <Input
              id="filter-start"
              type="date"
              value={filters.start}
              onChange={(event) => updateFilter("start", event.target.value)}
              aria-invalid={Boolean(rangeError)}
              className="h-11 tabular-nums sm:h-10"
            />
          </div>
          <div className="grid flex-1 gap-1.5 sm:max-w-52">
            <Label htmlFor="filter-end">Sampai tanggal</Label>
            <Input
              id="filter-end"
              type="date"
              value={filters.end}
              onChange={(event) => updateFilter("end", event.target.value)}
              aria-invalid={Boolean(rangeError)}
              className="h-11 tabular-nums sm:h-10"
            />
          </div>
          <div className="flex sm:ml-auto">
            <Button
              type="button"
              variant="ghost"
              className="h-11 w-full text-muted-foreground sm:w-auto"
              onClick={resetFilters}
              disabled={!hasActiveFilters || pendingReset}
              aria-busy={pendingReset}
            >
              {pendingReset ? (
                <Loader2 className="animate-spin" aria-hidden="true" />
              ) : (
                <RotateCcw aria-hidden="true" />
              )}
              Reset Filter
            </Button>
          </div>
        </div>

        {rangeError ? (
          <p role="alert" className="mt-3 flex items-center gap-1.5 text-xs font-medium text-danger">
            <CircleAlert className="size-3.5 shrink-0" aria-hidden="true" />
            {rangeError}
          </p>
        ) : (
          <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
            <Clock className="size-3.5 shrink-0" aria-hidden="true" />
            Semua waktu ditampilkan dalam WIB. Hari ini: {todayLabel}.
          </p>
        )}
      </section>

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 sm:px-5">
          <h2 className="text-sm font-semibold">Daftar transaksi</h2>
          {isPending ? (
            <Skeleton className="h-3 w-32" />
          ) : (
            <p className="text-xs text-muted-foreground tabular-nums">
              {total} transaksi ditemukan
            </p>
          )}
        </div>

        {isPending ? (
          <TransaksiResultsSkeleton />
        ) : paged.length === 0 ? (
          <div className="p-4 sm:p-6">
            {databaseEmpty ? (
              <EmptyState
                icon={ReceiptText}
                title="Belum ada transaksi tercatat"
                description="Transaksi yang disimpan dari layar Cek Kuota akan muncul di sini lengkap dengan item dan statusnya."
                action={
                  <Button asChild>
                    <Link href="/cek-kuota">
                      <ScanSearch aria-hidden="true" />
                      Catat Transaksi Pertama
                    </Link>
                  </Button>
                }
                className="border-0 bg-transparent py-8"
              />
            ) : (
              <EmptyState
                icon={Search}
                title="Tidak ada transaksi yang cocok"
                description={
                  rangeError
                    ? rangeError
                    : filters.start || filters.end
                      ? "Belum ada transaksi pada rentang tanggal ini yang cocok dengan filter lainnya. Ubah rentang atau reset filter."
                      : "Tidak ada transaksi yang cocok dengan kata kunci atau filter yang dipilih."
                }
                action={
                  hasActiveFilters ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={resetFilters}
                      disabled={pendingReset}
                      aria-busy={pendingReset}
                    >
                      {pendingReset ? (
                        <Loader2 className="animate-spin" aria-hidden="true" />
                      ) : (
                        <RotateCcw aria-hidden="true" />
                      )}
                      Reset Filter
                    </Button>
                  ) : undefined
                }
                className="border-0 bg-transparent py-8"
              />
            )}
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[920px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50 text-xs text-muted-foreground">
                    <th scope="col" className="py-2.5 pr-3 pl-5 font-semibold">
                      Kode Transaksi
                    </th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">
                      Waktu (WIB)
                    </th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">
                      Warga
                    </th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">
                      Produk
                    </th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">
                      Petugas
                    </th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">
                      Status
                    </th>
                    <th scope="col" className="py-2.5 pr-5 pl-3 text-right font-semibold">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {paged.map((trx) => {
                    const citizenName = citizenByNik.get(trx.citizen_nik) ?? "Warga tidak ditemukan";
                    const cashierName = userById.get(trx.created_by)?.full_name ?? "Pengguna tidak ditemukan";
                    return (
                      <tr key={trx.id} className="align-top transition-colors hover:bg-muted/35">
                        <td className="py-3.5 pr-3 pl-5 text-xs font-semibold whitespace-nowrap tabular-nums">
                          {trx.transaction_code}
                        </td>
                        <td className="px-3 py-3.5 text-xs whitespace-nowrap">
                          <span className="block text-foreground tabular-nums">
                            {formatWibDateShort(trx.created_at)}
                          </span>
                          <span className="block text-muted-foreground tabular-nums">
                            {formatWibTime(trx.created_at)}
                          </span>
                        </td>
                        <td className="px-3 py-3.5">
                          <span className="block text-[13px] font-medium">{citizenName}</span>
                          <span className="block text-xs text-muted-foreground tabular-nums">
                            {formatNik(trx.citizen_nik)}
                          </span>
                        </td>
                        <td className="px-3 py-3.5">
                          <ProductChips items={trx.items} />
                        </td>
                        <td className="px-3 py-3.5 text-[13px] whitespace-nowrap">
                          {cashierName}
                        </td>
                        <td className="px-3 py-3.5">
                          <TransactionStatusBadge status={trx.status} />
                        </td>
                        <td className="py-3 pr-5 pl-3 text-right">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setDetailId(trx.id)}
                            aria-label={`Lihat detail transaksi ${trx.transaction_code}`}
                          >
                            <Eye aria-hidden="true" />
                            Detail
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-border md:hidden">
              {paged.map((trx) => {
                const citizenName = citizenByNik.get(trx.citizen_nik) ?? "Warga tidak ditemukan";
                const cashierName = userById.get(trx.created_by)?.full_name ?? "Pengguna tidak ditemukan";
                return (
                  <li key={trx.id} className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold tracking-wide tabular-nums">
                          {trx.transaction_code}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                          {formatWibDateTime(trx.created_at)}
                        </p>
                      </div>
                      <TransactionStatusBadge status={trx.status} />
                    </div>

                    <div className="mt-3">
                      <p className="text-sm font-semibold">{citizenName}</p>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        NIK {formatNik(trx.citizen_nik)}
                      </p>
                    </div>

                    <ul className="mt-3 flex flex-wrap gap-1.5">
                      {trx.items.map((item) => (
                        <li
                          key={item.id}
                          className="inline-flex items-center gap-1 rounded-lg bg-muted px-2 py-1 text-xs"
                        >
                          <span className="font-medium">{item.product_name_snapshot}</span>
                          <span className="font-semibold text-muted-foreground tabular-nums">
                            ×{item.quantity} {item.unit_snapshot}
                          </span>
                        </li>
                      ))}
                    </ul>

                    <p className="mt-3 text-xs text-muted-foreground">
                      Petugas: <span className="font-medium text-foreground">{cashierName}</span>
                    </p>

                    <Button
                      type="button"
                      variant="outline"
                      className="mt-3 h-11 w-full"
                      onClick={() => setDetailId(trx.id)}
                      aria-label={`Lihat detail transaksi ${trx.transaction_code}`}
                    >
                      <Eye aria-hidden="true" />
                      Lihat Detail
                    </Button>
                  </li>
                );
              })}
            </ul>
          </>
        )}

        {paged.length > 0 ? (
          <Pagination
            page={currentPage}
            pageSize={PAGE_SIZE}
            total={total}
            onPageChange={(next) =>
              navigate({}, next, {
                source: next < currentPage ? "prev" : "next",
              })
            }
            itemLabel="transaksi"
            pending={paginationPending}
          />
        ) : null}
      </div>

      {detailTrx ? (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setDetailId(null);
          }}
        >
          <DialogContent className="sm:max-w-xl">
            <DialogHeader>
              <div className="flex flex-wrap items-center gap-2 pr-8">
                <DialogTitle>Detail Transaksi</DialogTitle>
                <TransactionStatusBadge status={detailTrx.status} />
              </div>
              <DialogDescription>
                Kode transaksi{" "}
                <span className="font-semibold text-foreground tabular-nums">
                  {detailTrx.transaction_code}
                </span>
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-4">
              <dl className="grid gap-x-4 gap-y-3 rounded-lg border border-border bg-muted/30 p-3.5 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-muted-foreground">Waktu transaksi (WIB)</dt>
                  <dd className="mt-0.5 font-medium tabular-nums">
                    {formatWibDateTime(detailTrx.created_at)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Petugas pencatat</dt>
                  <dd className="mt-0.5 font-medium">
                    {detailCashier?.full_name ?? "Pengguna tidak ditemukan"}
                    {detailCashier ? (
                      <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                        ({ROLE_LABEL[detailCashier.role]})
                      </span>
                    ) : null}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs text-muted-foreground">Warga penerima</dt>
                  <dd className="mt-0.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span className="font-medium">{detailCitizenName}</span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      NIK {formatNik(detailTrx.citizen_nik)}
                    </span>
                  </dd>
                </div>
              </dl>

              <div>
                <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  Item transaksi
                </h3>
                <div className="mt-2 overflow-hidden rounded-lg border border-border">
                  <div className="flex items-center justify-between gap-3 border-b border-border bg-muted/50 px-3.5 py-2 text-xs font-semibold text-muted-foreground">
                    <span>Produk</span>
                    <span>Jumlah</span>
                  </div>
                  <ul className="divide-y divide-border">
                    {detailTrx.items.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm"
                      >
                        <span className="min-w-0">
                          <span className="block font-medium">{item.product_name_snapshot}</span>
                          <span className="block text-xs text-muted-foreground">
                            Satuan: {item.unit_snapshot}
                          </span>
                        </span>
                        <span className="shrink-0 font-semibold tabular-nums">
                          {item.quantity} {item.unit_snapshot}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <div className="flex items-center justify-between gap-3 border-t border-border bg-muted/30 px-3.5 py-2 text-xs text-muted-foreground">
                    <span>
                      {detailTrx.items.length} produk dalam transaksi
                    </span>
                    <span className="tabular-nums">{detailTotalQuantity} item</span>
                  </div>
                </div>
              </div>

              {detailTrx.status === "VOIDED" ? (
                <div className="flex items-start gap-2.5 rounded-lg bg-danger-bg px-3.5 py-3 text-danger">
                  <Ban className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <div className="min-w-0 space-y-1 text-xs leading-relaxed">
                    <p className="text-sm font-semibold">Transaksi dibatalkan (VOID)</p>
                    <p>
                      <span className="font-semibold">Dibatalkan oleh:</span>{" "}
                      {detailVoider?.full_name ?? "Pengguna tidak ditemukan"}
                      {detailTrx.voided_at ? ` · ${formatWibDateTime(detailTrx.voided_at)}` : ""}
                    </p>
                    <p>
                      <span className="font-semibold">Alasan:</span>{" "}
                      {detailTrx.void_reason || "—"}
                    </p>
                    <p>
                      Kuota item sudah dikembalikan ke warga. Transaksi VOID tidak dapat diaktifkan
                      kembali.
                    </p>
                  </div>
                </div>
              ) : detailEligibility && !detailEligibility.allowed ? (
                <div className="flex items-start gap-2.5 rounded-lg bg-muted px-3.5 py-3 text-sm text-muted-foreground">
                  <Lock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <p className="text-xs leading-relaxed">{detailEligibility.message}</p>
                </div>
              ) : detailEligibility?.allowed && user.role === "PETUGAS" ? (
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Anda dapat membatalkan transaksi milik sendiri maksimal 15 menit setelah
                  transaksi dibuat.
                </p>
              ) : null}
            </div>

            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  Tutup
                </Button>
              </DialogClose>
              {detailTrx.status === "ACTIVE" && detailEligibility?.allowed ? (
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => openVoid(detailTrx)}
                >
                  <Ban aria-hidden="true" />
                  Batalkan Transaksi (Void)
                </Button>
              ) : null}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}

      <VoidTransactionDialog
        transaction={voidTarget}
        citizenName={voidTarget ? citizenByNik.get(voidTarget.citizen_nik) ?? "Warga tidak ditemukan" : ""}
        onClose={() => setVoidTargetId(null)}
      />
    </div>
  );
}

function ProductChips({ items }: { items: TransactionItem[] }) {
  return (
    <div className="flex max-w-60 flex-wrap gap-1">
      {items.map((item) => (
        <span
          key={item.id}
          className="inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 text-xs whitespace-nowrap"
        >
          <span>{item.product_name_snapshot}</span>
          <span className="font-semibold text-muted-foreground tabular-nums">
            ×{item.quantity}
          </span>
        </span>
      ))}
    </div>
  );
}
