"use client";

import { Loader2, Pencil, Search, UsersRound, X } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { WargaResultsSkeleton } from "@/components/shared/data-skeleton";
import { PageHeading } from "@/components/shared/page-heading";
import { Pagination } from "@/components/shared/pagination";
import { EditCitizenNameDialog } from "@/components/warga/edit-citizen-name-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useQueryNavigation } from "@/hooks/use-query-navigation";
import { formatNik } from "@/lib/nik";
import type { CitizenListItem } from "@/lib/queries/citizens";
import { LIMITS } from "@/lib/rules";
import type { Citizen } from "@/lib/types";
import { formatWibDateTime } from "@/lib/wib";

const PAGE_SIZE = LIMITS.pageSize;

export function WargaClient({
  rows,
  total,
  totalAll,
  page,
  search,
}: {
  rows: CitizenListItem[];
  total: number;
  totalAll: number;
  page: number;
  search: string;
}) {
  const { isPending, pendingSource, navigate: navigateQuery } = useQueryNavigation();
  const [input, setInput] = useState(search);
  const [editing, setEditing] = useState<Citizen | null>(null);
  const timerRef = useRef<number | null>(null);

  function navigate(nextSearch: string, nextPage: number, source: string) {
    const params = new URLSearchParams();
    if (nextSearch.trim()) params.set("q", nextSearch.trim());
    if (nextPage > 1) params.set("page", String(nextPage));
    const query = params.toString();
    navigateQuery(query ? `/warga?${query}` : "/warga", source);
  }

  function handleSearch(value: string) {
    setInput(value);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => navigate(value, 1, "search"), 300);
  }

  function clearSearch(source: "clear-input" | "clear-empty") {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setInput("");
    navigate("", 1, source);
  }

  const clearingInput = isPending && pendingSource === "clear-input";
  const clearingEmpty = isPending && pendingSource === "clear-empty";
  const hideResults = clearingInput || clearingEmpty;
  const showResultsSkeleton = isPending && !hideResults;
  const paginationPending: "prev" | "next" | "all" | null = !isPending
    ? null
    : pendingSource === "prev" || pendingSource === "next"
      ? pendingSource
      : "all";

  const heading = (
    <PageHeading
      title="Data warga penerima"
      description="Cari warga berdasarkan NIK atau nama."
    />
  );

  return (
    <div className="space-y-6">
      {heading}

      <section
        aria-label="Pencarian warga"
        className="rounded-xl border border-border bg-card p-4 shadow-xs sm:p-5"
      >
        <div className="grid max-w-xl gap-1.5">
          <Label htmlFor="warga-search">Cari warga</Label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="warga-search"
              type="search"
              placeholder="Cari NIK 16 digit atau nama warga"
              value={input}
              onChange={(event) => handleSearch(event.target.value)}
              className="h-11 pr-11 pl-9 sm:h-10"
            />
            {input || clearingInput ? (
              <button
                type="button"
                onClick={() => clearSearch("clear-input")}
                disabled={clearingInput}
                aria-busy={clearingInput}
                aria-label={clearingInput ? "Menghapus pencarian…" : "Hapus pencarian"}
                className="absolute top-1/2 right-0.5 grid size-10 -translate-y-1/2 place-items-center rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-60"
              >
                {clearingInput ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <X className="size-4" aria-hidden="true" />
                )}
              </button>
            ) : null}
          </div>
          <p className="text-xs text-muted-foreground">
            Pencarian mencocokkan nama dan deretan angka NIK (spasi diabaikan).
          </p>
        </div>
      </section>

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 sm:px-5">
          <h2 className="text-sm font-semibold">Daftar warga terdaftar</h2>
          {showResultsSkeleton ? (
            <Skeleton className="h-3 w-28" />
          ) : (
            <p className="text-xs text-muted-foreground tabular-nums">
              {total} dari {totalAll} warga
            </p>
          )}
        </div>

        {showResultsSkeleton ? (
          <WargaResultsSkeleton />
        ) : rows.length === 0 ? (
          <div className="p-4 sm:p-6">
            {totalAll === 0 ? (
              <EmptyState
                icon={UsersRound}
                title="Belum ada data warga"
                description="Data warga tersimpan otomatis saat transaksi pertama berhasil dicatat dari layar Cek Kuota."
                action={
                  <Button asChild>
                    <Link href="/cek-kuota">Buka Cek Kuota</Link>
                  </Button>
                }
                className="border-0 bg-transparent py-8"
              />
            ) : (
              <EmptyState
                icon={Search}
                title="Warga tidak ditemukan"
                description="Tidak ada warga dengan NIK atau nama yang cocok. Periksa kembali ejaan atau coba kata kunci lain."
                action={
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => clearSearch("clear-empty")}
                    disabled={clearingEmpty}
                    aria-busy={clearingEmpty}
                  >
                    {clearingEmpty ? (
                      <Loader2 className="animate-spin" aria-hidden="true" />
                    ) : (
                      <X aria-hidden="true" />
                    )}
                    {clearingEmpty ? "Menghapus…" : "Hapus Pencarian"}
                  </Button>
                }
                className="border-0 bg-transparent py-8"
              />
            )}
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[820px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50 text-xs text-muted-foreground">
                    <th scope="col" className="py-2.5 pr-3 pl-5 font-semibold">NIK</th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">Nama Lengkap</th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">Jumlah Transaksi</th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">Terakhir Transaksi (WIB)</th>
                    <th scope="col" className="py-2.5 pr-5 pl-3 text-right font-semibold">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rows.map((citizen) => (
                    <tr key={citizen.nik} className="align-top transition-colors hover:bg-muted/35">
                      <td className="py-3.5 pr-3 pl-5 text-xs font-semibold tracking-wide whitespace-nowrap tabular-nums">
                        {formatNik(citizen.nik)}
                      </td>
                      <td className="px-3 py-3.5">
                        <span className="block text-[13px] font-medium">{citizen.full_name}</span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          Terdaftar {formatWibDateTime(citizen.created_at).split(",")[0]}
                        </span>
                      </td>
                      <td className="px-3 py-3.5">
                        <span className="block text-[13px] font-semibold tabular-nums">
                          {citizen.total_transactions} transaksi
                        </span>
                        {citizen.total_transactions > 0 ? (
                          <span className="mt-0.5 block text-xs text-muted-foreground tabular-nums">
                            {citizen.active_transactions} aktif ·{" "}
                            {citizen.total_transactions - citizen.active_transactions} void
                          </span>
                        ) : (
                          <span className="mt-0.5 block text-xs text-muted-foreground">
                            Belum pernah bertransaksi
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3.5 text-xs whitespace-nowrap tabular-nums">
                        {citizen.last_transaction_at ? (
                          <span className="text-foreground">
                            {formatWibDateTime(citizen.last_transaction_at)}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="py-3 pr-5 pl-3 text-right">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setEditing(citizen)}
                          aria-label={`Edit nama warga ${citizen.full_name}`}
                        >
                          <Pencil aria-hidden="true" />
                          Edit Nama
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-border md:hidden">
              {rows.map((citizen) => (
                <li key={citizen.nik} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">{citizen.full_name}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                        NIK {formatNik(citizen.nik)}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-md bg-muted px-2 py-1 text-xs font-semibold tabular-nums">
                      {citizen.total_transactions} transaksi
                    </span>
                  </div>

                  <dl className="mt-3 grid grid-cols-2 gap-3 rounded-lg bg-muted/50 px-3 py-2.5 text-xs">
                    <div>
                      <dt className="text-muted-foreground">Status transaksi</dt>
                      <dd className="mt-0.5 font-medium tabular-nums">
                        {citizen.active_transactions} aktif ·{" "}
                        {citizen.total_transactions - citizen.active_transactions} void
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-muted-foreground">Terakhir (WIB)</dt>
                      <dd className="mt-0.5 font-medium tabular-nums">
                        {citizen.last_transaction_at
                          ? formatWibDateTime(citizen.last_transaction_at)
                          : "—"}
                      </dd>
                    </div>
                  </dl>

                  <Button
                    type="button"
                    variant="outline"
                    className="mt-3 h-11 w-full"
                    onClick={() => setEditing(citizen)}
                    aria-label={`Edit nama warga ${citizen.full_name}`}
                  >
                    <Pencil aria-hidden="true" />
                    Edit Nama
                  </Button>
                </li>
              ))}
            </ul>
          </>
        )}

        {rows.length > 0 ? (
          <Pagination
            page={page}
            pageSize={PAGE_SIZE}
            total={total}
            onPageChange={(next) =>
              navigate(input, next, next < page ? "prev" : "next")
            }
            itemLabel="warga"
            pending={paginationPending}
          />
        ) : null}
      </div>

      <EditCitizenNameDialog
        citizen={editing}
        onClose={() => setEditing(null)}
      />
    </div>
  );
}
