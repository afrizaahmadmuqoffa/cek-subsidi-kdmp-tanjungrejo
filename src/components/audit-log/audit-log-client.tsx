"use client";

import {
  Ban,
  Eye,
  Loader2,
  Package,
  RotateCcw,
  ScrollText,
  Search,
  UserCog,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import { useMemo, useState } from "react";
import { AuditLogResultsSkeleton } from "@/components/shared/data-skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeading } from "@/components/shared/page-heading";
import { Pagination } from "@/components/shared/pagination";
import { ToneBadge } from "@/components/shared/status-badges";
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
import { useQueryNavigation } from "@/hooks/use-query-navigation";
import { auditSummary } from "@/lib/audit";
import {
  AUDIT_ACTION_LABEL,
  AUDIT_CATEGORY_LABEL,
  AUDIT_ENTITY_LABEL,
  ROLE_LABEL,
  auditCategory,
  type AuditCategory,
} from "@/lib/labels";
import { maskNik } from "@/lib/nik";
import type { AuditLogListItem } from "@/lib/queries/audit";
import { LIMITS } from "@/lib/rules";
import type { AuditLog, User } from "@/lib/types";
import { formatWibDateTime, parseDateParam, parseWibDateEndExclusive } from "@/lib/wib";
import { cn } from "@/lib/utils";

type CategoryFilter = "ALL" | AuditCategory;

const PAGE_SIZE = LIMITS.pageSize;
const ALL = "ALL";

const CATEGORY_STYLE: Record<AuditCategory, { icon: LucideIcon; tone: string }> = {
  void: { icon: Ban, tone: "bg-danger-bg text-danger" },
  product: { icon: Package, tone: "bg-primary/10 text-primary" },
  user: { icon: UserCog, tone: "bg-warning-bg text-warning" },
  citizen: { icon: UsersRound, tone: "bg-success-bg text-success" },
};

const CATEGORY_OPTIONS: Exclude<CategoryFilter, "ALL">[] = [
  "void",
  "product",
  "user",
  "citizen",
];

function metaText(meta: Record<string, unknown>, key: string): string {
  const value = meta[key];
  if (typeof value === "string" || typeof value === "number") return String(value);
  return "";
}

function entityDisplay(log: AuditLog): string {
  const meta = log.metadata ?? {};
  if (log.entity_type === "transaction") {
    return metaText(meta, "transaction_code") || log.entity_id;
  }
  if (log.entity_type === "product") {
    return (
      metaText(meta, "product_name") ||
      metaText(meta, "new_name") ||
      metaText(meta, "name") ||
      log.entity_id
    );
  }
  if (log.entity_type === "user") {
    const username = metaText(meta, "username");
    return username ? `@${username}` : log.entity_id;
  }
  return maskNik(log.entity_id);
}

export function AuditLogClient({
  rows,
  total,
  totalAll,
  page,
  category,
  actorId,
  start,
  end,
  actorOptions,
}: {
  rows: AuditLogListItem[];
  total: number;
  totalAll: number;
  page: number;
  category: CategoryFilter;
  actorId: string;
  start: string;
  end: string;
  actorOptions: User[];
}) {
  const { isPending, pendingSource, navigate: navigateQuery } = useQueryNavigation();
  const [detailId, setDetailId] = useState<string | null>(null);

  const userById = useMemo(
    () => new Map(actorOptions.map((u) => [u.id, u])),
    [actorOptions],
  );

  const rangeError = useMemo(() => {
    const startDate = start ? parseDateParam(start) : null;
    const endDate = end ? parseWibDateEndExclusive(end) : null;
    if (start && !startDate) return "Tanggal mulai tidak valid.";
    if (end && !endDate) return "Tanggal selesai tidak valid.";
    if (startDate && endDate && startDate.getTime() >= endDate.getTime()) {
      return "Tanggal selesai tidak boleh lebih awal dari tanggal mulai.";
    }
    return null;
  }, [start, end]);

  function navigate(
    next: {
      category?: CategoryFilter;
      actorId?: string;
      start?: string;
      end?: string;
      page?: number;
    },
    source = "filter",
  ) {
    const c = next.category ?? category;
    const a = next.actorId ?? actorId;
    const s = next.start ?? start;
    const e = next.end ?? end;
    const p = next.page ?? 1;
    const params = new URLSearchParams();
    if (c !== "ALL") params.set("category", c);
    if (a) params.set("actor", a);
    if (s) params.set("start", s);
    if (e) params.set("end", e);
    if (p > 1) params.set("page", String(p));
    const query = params.toString();
    navigateQuery(query ? `/audit-log?${query}` : "/audit-log", source);
  }

  const hasActiveFilters = category !== "ALL" || actorId !== "" || start !== "" || end !== "";
  const pendingReset = isPending && pendingSource === "reset";
  const paginationPending: "prev" | "next" | "all" | null = !isPending
    ? null
    : pendingSource === "prev" || pendingSource === "next"
      ? pendingSource
      : "all";

  function resetFilters() {
    navigate({ category: "ALL", actorId: "", start: "", end: "", page: 1 }, "reset");
  }

  const headingDescription =
    "Jejak audit perubahan penting: pembatalan transaksi (void), perubahan produk dan kuota, koreksi nama warga, serta perubahan akun pengguna. Log bersifat catatan permanen dan tidak dapat diubah dari aplikasi.";

  const detailLog = detailId ? rows.find((log) => log.id === detailId) ?? null : null;
  const detailActor = detailLog ? userById.get(detailLog.actor_id) : undefined;
  const actorName = (id: string) => userById.get(id)?.full_name ?? "Pengguna tidak ditemukan";

  return (
    <div className="space-y-6">
      <PageHeading title="Jejak audit sistem" description={headingDescription} />

      <section
        aria-label="Filter audit log"
        className="rounded-xl border border-border bg-card p-4 shadow-xs sm:p-5"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">Filter aktivitas</h2>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-9 text-muted-foreground"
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

        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="grid gap-1.5">
            <Label htmlFor="audit-category">Kategori aktivitas</Label>
            <Select
              value={category}
              onValueChange={(value) => navigate({ category: value as CategoryFilter, page: 1 })}
            >
              <SelectTrigger id="audit-category" className="h-11 w-full sm:h-10">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua aktivitas</SelectItem>
                {CATEGORY_OPTIONS.map((item) => (
                  <SelectItem key={item} value={item}>
                    {AUDIT_CATEGORY_LABEL[item]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="audit-actor">Pelaku</Label>
            <Select
              value={actorId || ALL}
              onValueChange={(value) =>
                navigate({ actorId: value === ALL ? "" : value, page: 1 })
              }
            >
              <SelectTrigger id="audit-actor" className="h-11 w-full sm:h-10">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>Semua pelaku</SelectItem>
                {actorOptions.map((user) => (
                  <SelectItem key={user.id} value={user.id}>
                    {user.full_name} ({ROLE_LABEL[user.role]})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="audit-start">Dari tanggal</Label>
            <Input
              id="audit-start"
              type="date"
              value={start}
              onChange={(event) => navigate({ start: event.target.value, page: 1 })}
              aria-invalid={Boolean(rangeError)}
              className="h-11 tabular-nums sm:h-10"
            />
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="audit-end">Sampai tanggal</Label>
            <Input
              id="audit-end"
              type="date"
              value={end}
              onChange={(event) => navigate({ end: event.target.value, page: 1 })}
              aria-invalid={Boolean(rangeError)}
              className="h-11 tabular-nums sm:h-10"
            />
          </div>
        </div>

        {rangeError ? (
          <p role="alert" className="mt-3 text-xs font-medium text-danger">
            {rangeError}
          </p>
        ) : (
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            Kosongkan tanggal untuk melihat seluruh riwayat. Semua waktu ditampilkan dalam WIB.
          </p>
        )}
      </section>

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 sm:px-5">
          <h2 className="text-sm font-semibold">Daftar aktivitas</h2>
          {isPending ? (
            <Skeleton className="h-3 w-32" />
          ) : (
            <p className="text-xs text-muted-foreground tabular-nums">
              {total} aktivitas ditemukan
            </p>
          )}
        </div>

        {isPending ? (
          <AuditLogResultsSkeleton />
        ) : rows.length === 0 ? (
          <div className="p-4 sm:p-6">
            {totalAll === 0 ? (
              <EmptyState
                icon={ScrollText}
                title="Belum ada aktivitas tercatat"
                description="Pembatalan transaksi, perubahan produk atau kuota, koreksi nama warga, dan perubahan akun pengguna akan tercatat otomatis di sini."
                className="border-0 bg-transparent py-8"
              />
            ) : (
              <EmptyState
                icon={Search}
                title="Tidak ada aktivitas yang cocok"
                description={
                  rangeError
                    ? rangeError
                    : "Tidak ada log yang cocok dengan kategori, pelaku, atau rentang tanggal yang dipilih. Longgarkan filter untuk melihat aktivitas lainnya."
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
              <table className="w-full min-w-[980px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50 text-xs text-muted-foreground">
                    <th scope="col" className="py-2.5 pr-3 pl-5 font-semibold">Waktu (WIB)</th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">Pelaku</th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">Aktivitas</th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">Entitas</th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">Ringkasan</th>
                    <th scope="col" className="py-2.5 pr-5 pl-3 text-right font-semibold">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rows.map((log) => {
                    const cat = auditCategory(log.action);
                    const style = CATEGORY_STYLE[cat];
                    const Icon = style.icon;
                    const actor = userById.get(log.actor_id);
                    return (
                      <tr key={log.id} className="align-top transition-colors hover:bg-muted/35">
                        <td className="py-3.5 pr-3 pl-5 text-xs whitespace-nowrap tabular-nums">
                          {formatWibDateTime(log.created_at)}
                        </td>
                        <td className="px-3 py-3.5">
                          <span className="block text-[13px] font-medium whitespace-nowrap">
                            {log.actor_name ?? "Pengguna tidak ditemukan"}
                          </span>
                          {actor ? (
                            <span className="mt-0.5 block text-xs text-muted-foreground">
                              {ROLE_LABEL[actor.role]} · @{actor.username}
                            </span>
                          ) : null}
                        </td>
                        <td className="px-3 py-3.5">
                          <div className="flex items-start gap-2.5">
                            <span
                              className={cn(
                                "grid size-8 shrink-0 place-items-center rounded-lg",
                                style.tone,
                              )}
                              aria-hidden="true"
                            >
                              <Icon className="size-4" />
                            </span>
                            <span className="text-[13px] leading-snug font-medium">
                              {AUDIT_ACTION_LABEL[log.action]}
                            </span>
                          </div>
                        </td>
                        <td className="px-3 py-3.5">
                          <ToneBadge tone="neutral" className="h-5 px-2 text-[11px]">
                            {AUDIT_ENTITY_LABEL[log.entity_type]}
                          </ToneBadge>
                          <span className="mt-1 block max-w-36 truncate text-xs text-muted-foreground tabular-nums">
                            {entityDisplay(log)}
                          </span>
                        </td>
                        <td className="max-w-md px-3 py-3.5 text-[13px] leading-relaxed text-muted-foreground">
                          {auditSummary(log)}
                        </td>
                        <td className="py-3 pr-5 pl-3 text-right">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setDetailId(log.id)}
                            aria-label={`Lihat detail aktivitas ${AUDIT_ACTION_LABEL[log.action]}`}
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
              {rows.map((log) => {
                const cat = auditCategory(log.action);
                const style = CATEGORY_STYLE[cat];
                const Icon = style.icon;
                return (
                  <li key={log.id} className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <span
                          className={cn(
                            "grid size-9 shrink-0 place-items-center rounded-lg",
                            style.tone,
                          )}
                          aria-hidden="true"
                        >
                          <Icon className="size-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold leading-snug">
                            {AUDIT_ACTION_LABEL[log.action]}
                          </p>
                          <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                            {formatWibDateTime(log.created_at)}
                          </p>
                        </div>
                      </div>
                      <ToneBadge tone="neutral" className="h-5 px-2 text-[11px]">
                        {AUDIT_ENTITY_LABEL[log.entity_type]}
                      </ToneBadge>
                    </div>

                    <p className="mt-3 text-sm leading-relaxed text-foreground">
                      {auditSummary(log)}
                    </p>

                    <p className="mt-2 text-xs text-muted-foreground">
                      Pelaku:{" "}
                      <span className="font-medium text-foreground">
                        {actorName(log.actor_id)}
                      </span>
                      {" · "}
                      {AUDIT_CATEGORY_LABEL[cat]}
                    </p>

                    <Button
                      type="button"
                      variant="outline"
                      className="mt-3 h-11 w-full"
                      onClick={() => setDetailId(log.id)}
                      aria-label={`Lihat detail aktivitas ${AUDIT_ACTION_LABEL[log.action]}`}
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

        {rows.length > 0 ? (
          <Pagination
            page={page}
            pageSize={PAGE_SIZE}
            total={total}
            onPageChange={(next) =>
              navigate({ page: next }, next < page ? "prev" : "next")
            }
            itemLabel="aktivitas"
            pending={paginationPending}
          />
        ) : null}
      </div>

      {detailLog ? (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setDetailId(null);
          }}
        >
          <DialogContent className="sm:max-w-xl">
            <DialogHeader>
              <div className="flex items-center gap-2.5 pr-8">
                <span
                  className={cn(
                    "grid size-9 shrink-0 place-items-center rounded-lg",
                    CATEGORY_STYLE[auditCategory(detailLog.action)].tone,
                  )}
                  aria-hidden="true"
                >
                  {(() => {
                    const Icon = CATEGORY_STYLE[auditCategory(detailLog.action)].icon;
                    return <Icon className="size-4" />;
                  })()}
                </span>
                <DialogTitle>Detail Aktivitas Audit</DialogTitle>
              </div>
              <DialogDescription>
                Log <span className="font-mono text-xs">{detailLog.id}</span> ·{" "}
                {formatWibDateTime(detailLog.created_at, true)}
              </DialogDescription>
            </DialogHeader>

            <div className="rounded-lg bg-muted/60 px-3.5 py-3 text-sm leading-relaxed">
              {auditSummary(detailLog)}
            </div>

            <dl className="grid gap-x-4 gap-y-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-muted-foreground">Waktu kejadian (WIB)</dt>
                <dd className="mt-0.5 font-medium tabular-nums">
                  {formatWibDateTime(detailLog.created_at, true)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Pelaku</dt>
                <dd className="mt-0.5 font-medium">
                  {detailLog.actor_name ?? "Pengguna tidak ditemukan"}
                  {detailActor ? (
                    <span className="block text-xs font-normal text-muted-foreground">
                      {ROLE_LABEL[detailActor.role]} · @{detailActor.username}
                    </span>
                  ) : null}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Aktivitas</dt>
                <dd className="mt-0.5 font-medium">
                  {AUDIT_ACTION_LABEL[detailLog.action]}
                  <span className="block font-mono text-xs font-normal text-muted-foreground">
                    {detailLog.action}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Entitas</dt>
                <dd className="mt-0.5 font-medium">
                  {AUDIT_ENTITY_LABEL[detailLog.entity_type]}
                  <span className="block text-xs font-normal text-muted-foreground tabular-nums">
                    {detailLog.entity_type === "citizen"
                      ? maskNik(detailLog.entity_id)
                      : detailLog.entity_id}
                  </span>
                </dd>
              </div>
            </dl>

            <div>
              <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Metadata aktivitas
              </h3>
              <pre className="mt-2 max-h-64 overflow-auto rounded-lg border border-border bg-muted/50 p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap text-foreground">
                {JSON.stringify(detailLog.metadata ?? {}, null, 2)}
              </pre>
            </div>

            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  Tutup
                </Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}
    </div>
  );
}
