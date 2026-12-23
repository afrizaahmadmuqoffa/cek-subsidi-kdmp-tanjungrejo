import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

function LoadingRegion({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className={className}>
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="space-y-6">
        {children}
      </div>
    </div>
  );
}

function ResultsRegion({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true">{children}</div>
    </div>
  );
}

function HeadingSkeleton({
  actions,
  wide = false,
}: {
  actions?: ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
      <div className={cn("min-w-0 space-y-1.5", wide && "max-w-3xl")}>
        <Skeleton className="h-8 w-64 max-w-full" />
        <Skeleton className={cn("h-4 w-full", wide ? "max-w-2xl" : "max-w-lg")} />
        {wide ? <Skeleton className="h-4 w-3/4 max-w-xl" /> : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </div>
  );
}

function TableCardHeaderSkeleton() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 sm:px-5">
      <Skeleton className="h-4 w-36" />
      <Skeleton className="h-3 w-28" />
    </div>
  );
}

function PaginationSkeleton() {
  return (
    <div className="flex flex-col gap-3 border-t border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
      <Skeleton className="h-3 w-52 max-w-full" />
      <div className="flex items-center gap-2">
        <Skeleton className="h-11 flex-1 rounded-lg sm:h-9 sm:w-28 sm:flex-none" />
        <Skeleton className="h-3 w-14 shrink-0" />
        <Skeleton className="h-11 flex-1 rounded-lg sm:h-9 sm:w-28 sm:flex-none" />
      </div>
    </div>
  );
}

function FilterFieldSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("grid gap-2", className)}>
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-11 w-full rounded-lg sm:h-10" />
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <LoadingRegion label="Memuat dashboard…">
      <HeadingSkeleton
        actions={
          <>
            <Skeleton className="h-10 w-36 rounded-lg" />
            <Skeleton className="h-10 w-36 rounded-lg" />
          </>
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="rounded-xl border border-border bg-card p-4 shadow-xs sm:p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="size-9 shrink-0 rounded-lg" />
            </div>
            <Skeleton className="mt-3 h-8 w-16" />
            <Skeleton className="mt-2.5 h-3 w-full" />
            <Skeleton className="mt-1.5 h-3 w-2/3" />
          </div>
        ))}
      </section>

      <div className="grid gap-4 xl:grid-cols-5">
        <section className="rounded-xl border border-border bg-card p-4 shadow-xs sm:p-5 xl:col-span-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="space-y-2">
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-3 w-64 max-w-full" />
            </div>
            <Skeleton className="h-7 w-20 rounded-lg" />
          </div>
          <Skeleton className="mt-4 h-64 w-full rounded-lg" />
          <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-border pt-4 sm:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="flex items-center justify-between gap-2">
                <Skeleton className="h-3 w-12" />
                <Skeleton className="h-3 w-14" />
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-border bg-card p-4 shadow-xs sm:p-5 xl:col-span-2">
          <div className="space-y-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-3/4" />
          </div>
          <ul className="mt-4 divide-y divide-border">
            {Array.from({ length: 4 }).map((_, index) => (
              <li key={index} className="py-3.5 first:pt-0 last:pb-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-40" />
                  </div>
                  <Skeleton className="h-5 w-16" />
                </div>
                <Skeleton className="mt-2 h-2 w-full rounded-full" />
                <Skeleton className="mt-1.5 h-3 w-24" />
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 shadow-xs sm:p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3.5">
          <Skeleton className="size-11 shrink-0 rounded-lg" />
          <div className="w-full min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Skeleton className="h-4 w-56 max-w-full" />
              <Skeleton className="h-5 w-28 rounded-md" />
            </div>
            <Skeleton className="h-3 w-full max-w-xl" />
            <Skeleton className="h-3 w-2/3 max-w-md" />
            <Skeleton className="h-3 w-40" />
          </div>
        </div>
        <div className="flex shrink-0 flex-col gap-2 sm:flex-row lg:justify-end">
          <Skeleton className="h-11 w-full rounded-lg sm:h-10 sm:w-32" />
          <Skeleton className="h-11 w-full rounded-lg sm:h-10 sm:w-32" />
        </div>
      </section>
    </LoadingRegion>
  );
}

export function CekKuotaSkeleton() {
  return (
    <LoadingRegion
      label="Memuat cek kuota…"
      className="mx-auto w-full max-w-5xl"
    >
      <HeadingSkeleton />

      <section className="rounded-xl border border-border bg-card p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
          <div className="grid flex-1 gap-2">
            <Skeleton className="h-4 w-56 max-w-full" />
            <Skeleton className="h-12 w-full rounded-lg sm:h-11" />
            <Skeleton className="h-3 w-80 max-w-full" />
          </div>
          <Skeleton className="h-12 w-full shrink-0 rounded-lg sm:mt-5 sm:h-11 sm:w-28" />
        </div>
      </section>

      <div className="rounded-xl border border-dashed border-border bg-card/70 px-6 py-10 text-center">
        <Skeleton className="mx-auto size-12 rounded-xl" />
        <Skeleton className="mx-auto mt-4 h-5 w-52 max-w-full" />
        <Skeleton className="mx-auto mt-2.5 h-4 w-full max-w-md" />
        <Skeleton className="mx-auto mt-1.5 h-4 w-4/5 max-w-sm" />
        <div className="mx-auto mt-5 flex max-w-lg flex-col items-center justify-center gap-2 sm:flex-row sm:gap-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-5 w-32 rounded-full" />
          ))}
        </div>
      </div>
    </LoadingRegion>
  );
}

export function ProdukSkeleton() {
  return (
    <LoadingRegion label="Memuat produk…">
      <HeadingSkeleton
        actions={<Skeleton className="h-10 w-36 rounded-lg" />}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex w-fit rounded-lg bg-muted p-1">
          <Skeleton className="h-9 w-20 rounded-md sm:h-8" />
          <Skeleton className="h-9 w-20 rounded-md sm:h-8" />
          <Skeleton className="h-9 w-24 rounded-md sm:h-8" />
        </div>
        <Skeleton className="h-4 w-48" />
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
        <TableCardHeaderSkeleton />

        <div className="hidden overflow-x-auto md:block">
          <div className="min-w-[900px]">
            <div className="grid grid-cols-[70px_minmax(160px,1.2fr)_minmax(220px,1.5fr)_110px_130px_190px] gap-4 border-b border-border bg-muted/50 px-5 py-2.5">
              <Skeleton className="h-3 w-12" />
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-3 w-12" />
              <Skeleton className="h-3 w-16" />
              <Skeleton className="ml-auto h-3 w-12" />
            </div>
            <div className="divide-y divide-border">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="grid grid-cols-[70px_minmax(160px,1.2fr)_minmax(220px,1.5fr)_110px_130px_190px] items-start gap-4 px-5 py-3.5"
                >
                  <Skeleton className="h-4 w-6" />
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-44 max-w-full" />
                    <Skeleton className="h-3 w-48 max-w-full" />
                  </div>
                  <Skeleton className="h-5 w-16 rounded-full" />
                  <Skeleton className="h-4 w-24" />
                  <div className="flex justify-end gap-1.5">
                    <Skeleton className="h-9 w-20 rounded-lg" />
                    <Skeleton className="h-9 w-28 rounded-lg" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <ul className="divide-y divide-border md:hidden">
          {Array.from({ length: 3 }).map((_, index) => (
            <li key={index} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-28" />
                </div>
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
              <div className="mt-3 space-y-1.5 rounded-lg bg-muted/60 px-3 py-2.5">
                <Skeleton className="h-4 w-40 max-w-full" />
                <Skeleton className="h-3 w-48 max-w-full" />
              </div>
              <Skeleton className="mt-2.5 h-3 w-32" />
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Skeleton className="h-11 w-full rounded-lg" />
                <Skeleton className="h-11 w-full rounded-lg" />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </LoadingRegion>
  );
}

export function TransaksiResultsSkeleton() {
  return (
    <ResultsRegion label="Memuat data transaksi…">
      <div className="hidden overflow-x-auto md:block">
        <div className="min-w-[920px]">
          <div className="grid grid-cols-[120px_100px_minmax(150px,1fr)_minmax(180px,1.2fr)_120px_90px_110px] gap-4 border-b border-border bg-muted/50 px-5 py-2.5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-3 w-14" />
            <Skeleton className="h-3 w-14" />
            <Skeleton className="h-3 w-14" />
            <Skeleton className="h-3 w-14" />
            <Skeleton className="ml-auto h-3 w-12" />
          </div>
          <div className="divide-y divide-border">
            {Array.from({ length: 5 }).map((_, index) => (
              <div
                key={index}
                className="grid grid-cols-[120px_100px_minmax(150px,1fr)_minmax(180px,1.2fr)_120px_90px_110px] items-start gap-4 px-5 py-3.5"
              >
                <Skeleton className="mt-0.5 h-4 w-24" />
                <div className="space-y-1.5">
                  <Skeleton className="h-3.5 w-20" />
                  <Skeleton className="h-3 w-10" />
                </div>
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-32 max-w-full" />
                  <Skeleton className="h-3 w-28" />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Skeleton className="h-5 w-20 rounded-md" />
                  <Skeleton className="h-5 w-24 rounded-md" />
                </div>
                <Skeleton className="mt-0.5 h-4 w-24" />
                <Skeleton className="h-5 w-16 rounded-full" />
                <Skeleton className="ml-auto h-9 w-24 rounded-lg" />
              </div>
            ))}
          </div>
        </div>
      </div>

      <ul className="divide-y divide-border md:hidden">
        {Array.from({ length: 3 }).map((_, index) => (
          <li key={index} className="p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1.5">
                <Skeleton className="h-3.5 w-28" />
                <Skeleton className="h-3 w-36" />
              </div>
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
            <div className="mt-3 space-y-1.5">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-40" />
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Skeleton className="h-6 w-24 rounded-lg" />
              <Skeleton className="h-6 w-20 rounded-lg" />
            </div>
            <Skeleton className="mt-3 h-3 w-40" />
            <Skeleton className="mt-3 h-11 w-full rounded-lg" />
          </li>
        ))}
      </ul>
    </ResultsRegion>
  );
}

export function TransaksiSkeleton() {
  return (
    <LoadingRegion label="Memuat transaksi…">
      <HeadingSkeleton
        actions={<Skeleton className="h-10 w-32 rounded-lg" />}
      />

      <section className="rounded-xl border border-border bg-card p-4 shadow-xs sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <FilterFieldSkeleton key={index} />
          ))}
        </div>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
          <FilterFieldSkeleton className="flex-1 sm:max-w-52" />
          <FilterFieldSkeleton className="flex-1 sm:max-w-52" />
          <Skeleton className="h-11 w-full rounded-lg sm:ml-auto sm:w-32" />
        </div>
        <div className="mt-3 flex items-center gap-1.5">
          <Skeleton className="size-3.5 shrink-0 rounded-full" />
          <Skeleton className="h-3 w-64 max-w-full" />
        </div>
      </section>

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
        <TableCardHeaderSkeleton />
        <TransaksiResultsSkeleton />
        <PaginationSkeleton />
      </div>
    </LoadingRegion>
  );
}

export function WargaResultsSkeleton() {
  return (
    <ResultsRegion label="Memuat data warga…">
      <div className="hidden overflow-x-auto md:block">
        <div className="min-w-[820px]">
          <div className="grid grid-cols-[140px_minmax(190px,1.2fr)_150px_180px_130px] gap-4 border-b border-border bg-muted/50 px-5 py-2.5">
            <Skeleton className="h-3 w-12" />
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-3 w-32" />
            <Skeleton className="ml-auto h-3 w-12" />
          </div>
          <div className="divide-y divide-border">
            {Array.from({ length: 5 }).map((_, index) => (
              <div
                key={index}
                className="grid grid-cols-[140px_minmax(190px,1.2fr)_150px_180px_130px] items-start gap-4 px-5 py-3.5"
              >
                <Skeleton className="mt-0.5 h-4 w-32" />
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-36 max-w-full" />
                  <Skeleton className="h-3 w-28" />
                </div>
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-3 w-32" />
                </div>
                <Skeleton className="mt-0.5 h-4 w-36" />
                <Skeleton className="ml-auto h-9 w-24 rounded-lg" />
              </div>
            ))}
          </div>
        </div>
      </div>

      <ul className="divide-y divide-border md:hidden">
        {Array.from({ length: 3 }).map((_, index) => (
          <li key={index} className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-40" />
              </div>
              <Skeleton className="h-6 w-20 rounded-md" />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 rounded-lg bg-muted/50 px-3 py-2.5">
              <div className="space-y-1.5">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-3 w-28" />
              </div>
              <div className="space-y-1.5">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-3 w-28" />
              </div>
            </div>
            <Skeleton className="mt-3 h-11 w-full rounded-lg" />
          </li>
        ))}
      </ul>
    </ResultsRegion>
  );
}

export function WargaSkeleton() {
  return (
    <LoadingRegion label="Memuat data warga…">
      <HeadingSkeleton />

      <section className="rounded-xl border border-border bg-card p-4 shadow-xs sm:p-5">
        <div className="grid max-w-xl gap-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-11 w-full rounded-lg sm:h-10" />
          <Skeleton className="h-3 w-full max-w-md" />
        </div>
      </section>

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
        <TableCardHeaderSkeleton />
        <WargaResultsSkeleton />
        <PaginationSkeleton />
      </div>
    </LoadingRegion>
  );
}

export function PenggunaResultsSkeleton() {
  return (
    <ResultsRegion label="Memuat data pengguna…">
      <div className="hidden overflow-x-auto md:block">
        <div className="min-w-[860px]">
          <div className="grid grid-cols-[minmax(180px,1.4fr)_100px_100px_130px_150px] gap-4 border-b border-border bg-muted/50 px-5 py-2.5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-3 w-12" />
            <Skeleton className="h-3 w-12" />
            <Skeleton className="h-3 w-14" />
            <Skeleton className="ml-auto h-3 w-12" />
          </div>
          <div className="divide-y divide-border">
            {Array.from({ length: 5 }).map((_, index) => (
              <div
                key={index}
                className="grid grid-cols-[minmax(180px,1.4fr)_100px_100px_130px_150px] items-start gap-4 px-5 py-3.5"
              >
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-36 max-w-full" />
                  <Skeleton className="h-3 w-24" />
                </div>
                <Skeleton className="h-5 w-16 rounded-full" />
                <Skeleton className="h-5 w-16 rounded-full" />
                <Skeleton className="mt-0.5 h-4 w-24" />
                <Skeleton className="ml-auto h-9 w-24 rounded-lg" />
              </div>
            ))}
          </div>
        </div>
      </div>

      <ul className="divide-y divide-border md:hidden">
        {Array.from({ length: 3 }).map((_, index) => (
          <li key={index} className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-24" />
              </div>
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
            <div className="mt-3 flex items-center gap-2">
              <Skeleton className="h-5 w-16 rounded-full" />
              <Skeleton className="h-3 w-28" />
            </div>
            <Skeleton className="mt-3 h-11 w-full rounded-lg" />
          </li>
        ))}
      </ul>
    </ResultsRegion>
  );
}

export function PenggunaSkeleton() {
  return (
    <LoadingRegion label="Memuat data pengguna…">
      <HeadingSkeleton
        actions={<Skeleton className="h-10 w-40 rounded-lg" />}
      />

      <section className="rounded-xl border border-border bg-card p-4 shadow-xs sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-9 w-32 rounded-lg" />
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <FilterFieldSkeleton className="sm:col-span-2 lg:col-span-2" />
          <FilterFieldSkeleton />
          <FilterFieldSkeleton />
        </div>
      </section>

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
        <TableCardHeaderSkeleton />
        <PenggunaResultsSkeleton />
        <PaginationSkeleton />
      </div>
    </LoadingRegion>
  );
}

export function LaporanSummarySkeleton() {
  return (
    <ResultsRegion label="Memuat ringkasan laporan…">
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="rounded-xl border border-border bg-card p-4 shadow-xs"
          >
            <div className="flex items-start justify-between gap-3">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="size-9 shrink-0 rounded-lg" />
            </div>
            <Skeleton className="mt-3 h-7 w-16" />
            <Skeleton className="mt-2.5 h-3 w-full" />
            <Skeleton className="mt-1.5 h-3 w-2/3" />
          </div>
        ))}
      </section>
    </ResultsRegion>
  );
}

export function LaporanResultsSkeleton() {
  return (
    <ResultsRegion label="Memuat baris laporan…">
      <div className="hidden overflow-x-auto md:block">
        <div className="min-w-[1120px]">
          <div className="grid grid-cols-[130px_110px_140px_minmax(130px,1fr)_minmax(140px,1fr)_50px_70px_110px_90px_minmax(120px,1.2fr)] gap-4 border-b border-border bg-muted/50 px-5 py-2.5">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-3 w-10" />
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-3 w-24" />
            <Skeleton className="ml-auto h-3 w-10" />
            <Skeleton className="h-3 w-12" />
            <Skeleton className="h-3 w-14" />
            <Skeleton className="h-3 w-12" />
            <Skeleton className="h-3 w-20" />
          </div>
          <div className="divide-y divide-border">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="grid grid-cols-[130px_110px_140px_minmax(130px,1fr)_minmax(140px,1fr)_50px_70px_110px_90px_minmax(120px,1.2fr)] items-start gap-4 px-5 py-3.5"
              >
                <Skeleton className="mt-0.5 h-4 w-28" />
                <Skeleton className="mt-0.5 h-4 w-24" />
                <Skeleton className="mt-0.5 h-4 w-32" />
                <Skeleton className="mt-0.5 h-4 w-32 max-w-full" />
                <Skeleton className="mt-0.5 h-4 w-28 max-w-full" />
                <Skeleton className="mt-0.5 ml-auto h-4 w-6" />
                <Skeleton className="mt-0.5 h-4 w-8" />
                <Skeleton className="mt-0.5 h-4 w-24" />
                <Skeleton className="h-5 w-16 rounded-full" />
                <Skeleton className="mt-0.5 h-4 w-28 max-w-full" />
              </div>
            ))}
          </div>
        </div>
      </div>

      <ul className="divide-y divide-border md:hidden">
        {Array.from({ length: 3 }).map((_, index) => (
          <li key={index} className="p-4">
            <div className="flex items-start justify-between gap-2">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
            <Skeleton className="mt-1.5 h-3 w-36" />
            <div className="mt-3 space-y-1.5">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-40" />
            </div>
            <div className="mt-3 flex items-center justify-between gap-3 rounded-lg bg-muted/70 px-3 py-2">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-3 w-12" />
            </div>
            <Skeleton className="mt-2.5 h-3 w-40" />
          </li>
        ))}
      </ul>
    </ResultsRegion>
  );
}

export function LaporanSkeleton() {
  return (
    <LoadingRegion label="Memuat laporan…">
      <HeadingSkeleton />

      <section className="rounded-xl border border-border bg-card p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="w-full space-y-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-full max-w-xl" />
            <Skeleton className="h-3 w-2/3 max-w-md" />
          </div>
          <div className="flex w-full shrink-0 flex-col gap-2 sm:w-72">
            <div className="grid grid-cols-2 gap-2">
              <Skeleton className="h-11 w-full rounded-lg sm:h-10" />
              <Skeleton className="h-11 w-full rounded-lg sm:h-10" />
            </div>
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-2/3" />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-border pt-4">
          <Skeleton className="mr-1 h-3 w-24" />
          <Skeleton className="h-9 w-20 rounded-lg" />
          <Skeleton className="h-9 w-24 rounded-lg" />
          <Skeleton className="h-9 w-24 rounded-lg" />
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, index) => (
            <FilterFieldSkeleton key={index} />
          ))}
        </div>

        <div className="mt-3 flex items-start gap-1.5">
          <Skeleton className="mt-0.5 size-3.5 shrink-0 rounded" />
          <div className="w-full space-y-1.5">
            <Skeleton className="h-3 w-full max-w-2xl" />
            <Skeleton className="h-3 w-2/3 max-w-xl" />
          </div>
        </div>
      </section>

      <LaporanSummarySkeleton />

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 sm:px-5">
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-3 w-56 max-w-full" />
          </div>
          <Skeleton className="h-3 w-28" />
        </div>
        <LaporanResultsSkeleton />
        <PaginationSkeleton />
      </div>
    </LoadingRegion>
  );
}

export function AuditLogResultsSkeleton() {
  return (
    <ResultsRegion label="Memuat data audit log…">
      <div className="hidden overflow-x-auto md:block">
        <div className="min-w-[980px]">
          <div className="grid grid-cols-[140px_minmax(150px,1fr)_minmax(180px,1.2fr)_140px_minmax(200px,1.6fr)_100px] gap-4 border-b border-border bg-muted/50 px-5 py-2.5">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-3 w-20" />
            <Skeleton className="ml-auto h-3 w-12" />
          </div>
          <div className="divide-y divide-border">
            {Array.from({ length: 5 }).map((_, index) => (
              <div
                key={index}
                className="grid grid-cols-[140px_minmax(150px,1fr)_minmax(180px,1.2fr)_140px_minmax(200px,1.6fr)_100px] items-start gap-4 px-5 py-3.5"
              >
                <Skeleton className="mt-0.5 h-4 w-32" />
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-32 max-w-full" />
                  <Skeleton className="h-3 w-24" />
                </div>
                <div className="flex items-center gap-2.5">
                  <Skeleton className="size-8 shrink-0 rounded-lg" />
                  <Skeleton className="h-4 w-32 max-w-full" />
                </div>
                <div className="space-y-1.5">
                  <Skeleton className="h-5 w-16 rounded-md" />
                  <Skeleton className="h-3 w-24" />
                </div>
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-full max-w-64" />
                  <Skeleton className="h-3 w-2/3 max-w-48" />
                </div>
                <Skeleton className="ml-auto h-9 w-24 rounded-lg" />
              </div>
            ))}
          </div>
        </div>
      </div>

      <ul className="divide-y divide-border md:hidden">
        {Array.from({ length: 3 }).map((_, index) => (
          <li key={index} className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-2.5">
                <Skeleton className="size-9 shrink-0 rounded-lg" />
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-32" />
                </div>
              </div>
              <Skeleton className="h-5 w-16 rounded-md" />
            </div>
            <div className="mt-3 space-y-1.5">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-4/5" />
            </div>
            <Skeleton className="mt-2 h-3 w-44 max-w-full" />
            <Skeleton className="mt-3 h-11 w-full rounded-lg" />
          </li>
        ))}
      </ul>
    </ResultsRegion>
  );
}

export function AuditLogSkeleton() {
  return (
    <LoadingRegion label="Memuat audit log…">
      <HeadingSkeleton wide />

      <section className="rounded-xl border border-border bg-card p-4 shadow-xs sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-9 w-32 rounded-lg" />
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <FilterFieldSkeleton key={index} />
          ))}
        </div>
        <Skeleton className="mt-3 h-3 w-full max-w-md" />
      </section>

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
        <TableCardHeaderSkeleton />
        <AuditLogResultsSkeleton />
        <PaginationSkeleton />
      </div>
    </LoadingRegion>
  );
}

export function LoginSkeleton() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center bg-background px-5 py-8">
      <div
        role="status"
        aria-live="polite"
        aria-busy="true"
        className="flex w-full flex-col items-center"
      >
        <span className="sr-only">Memuat halaman masuk…</span>
        <section
          aria-hidden="true"
          className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-xs sm:p-8"
        >
          <div className="space-y-2">
            <Skeleton className="h-8 w-56 max-w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
          </div>
          <div className="mt-6 grid gap-4">
            <div className="grid gap-2">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-11 w-full rounded-lg sm:h-10" />
            </div>
            <div className="grid gap-2">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-11 w-full rounded-lg sm:h-10" />
            </div>
            <Skeleton className="mt-1 h-11 w-full rounded-lg" />
          </div>
        </section>
        <div aria-hidden="true" className="mt-6 w-full max-w-md space-y-1.5">
          <Skeleton className="mx-auto h-3 w-4/5" />
          <Skeleton className="mx-auto h-3 w-3/5" />
        </div>
      </div>
    </main>
  );
}
