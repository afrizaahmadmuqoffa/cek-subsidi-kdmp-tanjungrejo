"use client";

import {
  KeyRound,
  Loader2,
  MoreHorizontal,
  Pencil,
  Plus,
  Power,
  PowerOff,
  RotateCcw,
  Search,
  UserCog,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { setUserActiveAction } from "@/app/actions/user.actions";
import { ResetPasswordDialog } from "@/components/pengguna/reset-password-dialog";
import { UserFormDialog } from "@/components/pengguna/user-form-dialog";
import { PenggunaResultsSkeleton } from "@/components/shared/data-skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeading } from "@/components/shared/page-heading";
import { Pagination } from "@/components/shared/pagination";
import { RoleBadge, UserActiveBadge } from "@/components/shared/status-badges";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { ROLE_LABEL } from "@/lib/labels";
import { LIMITS, validateUserDeactivation } from "@/lib/rules";
import type { Role, SessionUser, User } from "@/lib/types";
import { formatWibDateShort } from "@/lib/wib";
import { cn } from "@/lib/utils";

type RoleFilter = "ALL" | Role;
type StatusFilter = "ALL" | "ACTIVE" | "INACTIVE";

const PAGE_SIZE = LIMITS.pageSize;

export function PenggunaClient({
  actor,
  rows,
  total,
  totalAll,
  page,
  search,
  roleFilter,
  statusFilter,
  allUsers,
}: {
  actor: SessionUser;
  rows: User[];
  total: number;
  totalAll: number;
  page: number;
  search: string;
  roleFilter: RoleFilter;
  statusFilter: StatusFilter;
  allUsers: User[];
}) {
  const router = useRouter();
  const { isPending, pendingSource, navigate: navigateQuery } = useQueryNavigation();
  const [input, setInput] = useState(search);
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<"create" | "edit">("create");
  const [editing, setEditing] = useState<User | null>(null);
  const [resetTarget, setResetTarget] = useState<User | null>(null);
  const [toggleTarget, setToggleTarget] = useState<User | null>(null);
  const [togglePending, setTogglePending] = useState(false);
  const timerRef = useRef<number | null>(null);

  function navigate(
    next: {
      search?: string;
      role?: RoleFilter;
      status?: StatusFilter;
      page?: number;
    },
    source = "filter",
  ) {
    const s = next.search ?? input;
    const r = next.role ?? roleFilter;
    const st = next.status ?? statusFilter;
    const p = next.page ?? 1;
    const params = new URLSearchParams();
    if (s.trim()) params.set("q", s.trim());
    if (r !== "ALL") params.set("role", r);
    if (st !== "ALL") params.set("status", st);
    if (p > 1) params.set("page", String(p));
    const query = params.toString();
    navigateQuery(query ? `/pengguna?${query}` : "/pengguna", source);
  }

  function handleSearch(value: string) {
    setInput(value);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => navigate({ search: value, page: 1 }, "search"), 300);
  }

  function resetFilters() {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setInput("");
    navigate({ search: "", role: "ALL", status: "ALL", page: 1 }, "reset");
  }

  const pendingReset = isPending && pendingSource === "reset";
  const paginationPending: "prev" | "next" | "all" | null = !isPending
    ? null
    : pendingSource === "prev" || pendingSource === "next"
      ? pendingSource
      : "all";

  function openCreate() {
    setFormMode("create");
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(user: User) {
    setFormMode("edit");
    setEditing(user);
    setFormOpen(true);
  }

  function handleRequestToggle(user: User) {
    if (user.is_active) {
      const guard = validateUserDeactivation(
        actor,
        { id: user.id, role: user.role, is_active: user.is_active },
        allUsers,
      );
      if (guard) {
        toast.error(guard);
        return;
      }
    }
    setToggleTarget(user);
  }

  async function handleToggleConfirm() {
    if (!toggleTarget || togglePending) return;
    const target = toggleTarget;
    const nextActive = !target.is_active;
    setTogglePending(true);
    try {
      const result = await setUserActiveAction(target.id, nextActive);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(
        nextActive
          ? `Akun @${target.username} diaktifkan kembali.`
          : `Akun @${target.username} dinonaktifkan dan tidak dapat masuk lagi.`,
      );
      setToggleTarget(null);
      router.refresh();
    } catch {
      toast.error("Koneksi terputus saat mengubah status akun. Coba lagi.");
    } finally {
      setTogglePending(false);
    }
  }

  const headingDescription =
    "Kelola akun pengurus dan petugas loket.";

  const hasActiveFilters =
    input.trim() !== "" || roleFilter !== "ALL" || statusFilter !== "ALL";

  return (
    <div className="space-y-6">
      <PageHeading
        title="Kelola akun pengurus & petugas"
        description={headingDescription}
        actions={
          <Button type="button" onClick={openCreate}>
            <Plus aria-hidden="true" />
            Tambah Pengguna
          </Button>
        }
      />

      <section
        aria-label="Filter pengguna"
        className="rounded-xl border border-border bg-card p-4 shadow-xs sm:p-5"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">Filter pengguna</h2>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={resetFilters}
            disabled={!hasActiveFilters || pendingReset}
            aria-busy={pendingReset}
            className="h-9 text-muted-foreground"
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
          <div className="grid gap-1.5 sm:col-span-2 lg:col-span-2">
            <Label htmlFor="user-search">Cari pengguna</Label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="user-search"
                type="search"
                placeholder="Cari nama lengkap atau username"
                value={input}
                onChange={(event) => handleSearch(event.target.value)}
                className="h-11 pl-9 sm:h-10"
              />
            </div>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="user-filter-role">Peran</Label>
            <Select
              value={roleFilter}
              onValueChange={(value) => navigate({ role: value as RoleFilter, page: 1 })}
            >
              <SelectTrigger id="user-filter-role" className="h-11 w-full sm:h-10">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua peran</SelectItem>
                <SelectItem value="ADMIN">Admin</SelectItem>
                <SelectItem value="PETUGAS">Petugas</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="user-filter-status">Status</Label>
            <Select
              value={statusFilter}
              onValueChange={(value) => navigate({ status: value as StatusFilter, page: 1 })}
            >
              <SelectTrigger id="user-filter-status" className="h-11 w-full sm:h-10">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua status</SelectItem>
                <SelectItem value="ACTIVE">Aktif</SelectItem>
                <SelectItem value="INACTIVE">Nonaktif</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </section>

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 sm:px-5">
          <h2 className="text-sm font-semibold">Daftar pengguna</h2>
          {isPending ? (
            <Skeleton className="h-3 w-28" />
          ) : (
            <p className="text-xs text-muted-foreground tabular-nums">
              {total} dari {totalAll} pengguna
            </p>
          )}
        </div>

        {isPending ? (
          <PenggunaResultsSkeleton />
        ) : rows.length === 0 ? (
          <div className="p-4 sm:p-6">
            {totalAll === 0 ? (
              <EmptyState
                icon={UserCog}
                title="Belum ada pengguna"
                description="Tambahkan akun Admin atau Petugas agar koperasi dapat mulai melayani loket."
                action={
                  <Button type="button" onClick={openCreate}>
                    <Plus aria-hidden="true" />
                    Tambah Pengguna
                  </Button>
                }
                className="border-0 bg-transparent py-8"
              />
            ) : (
              <EmptyState
                icon={Search}
                title="Pengguna tidak ditemukan"
                description="Tidak ada akun yang cocok dengan kata kunci, peran, atau status yang dipilih."
                action={
                  <Button type="button" variant="outline" onClick={resetFilters}>
                    <RotateCcw aria-hidden="true" />
                    Reset Filter
                  </Button>
                }
                className="border-0 bg-transparent py-8"
              />
            )}
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[860px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50 text-xs text-muted-foreground">
                    <th scope="col" className="py-2.5 pr-3 pl-5 font-semibold">Nama & Username</th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">Peran</th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">Status</th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">Dibuat</th>
                    <th scope="col" className="py-2.5 pr-5 pl-3 text-right font-semibold">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rows.map((user) => (
                    <tr
                      key={user.id}
                      className={cn(
                        "align-top transition-colors hover:bg-muted/35",
                        !user.is_active && "bg-muted/20",
                      )}
                    >
                      <td className="py-3.5 pr-3 pl-5">
                        <span className="block text-[13px] font-semibold">{user.full_name}</span>
                        <span className="mt-0.5 block font-mono text-xs text-muted-foreground">
                          @{user.username}
                        </span>
                      </td>
                      <td className="px-3 py-3.5">
                        <RoleBadge role={user.role} />
                      </td>
                      <td className="px-3 py-3.5">
                        <UserActiveBadge active={user.is_active} />
                      </td>
                      <td className="px-3 py-3.5 text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                        {formatWibDateShort(user.created_at)}
                      </td>
                      <td className="py-3 pr-5 pl-3 text-right">
                        <UserActionsMenu
                          user={user}
                          triggerLabel="Kelola"
                          triggerClassName="h-9"
                          onEdit={openEdit}
                          onReset={setResetTarget}
                          onToggle={handleRequestToggle}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-border md:hidden">
              {rows.map((user) => (
                <li key={user.id} className={cn("p-4", !user.is_active && "bg-muted/20")}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">{user.full_name}</p>
                      <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                        @{user.username}
                      </p>
                    </div>
                    <UserActiveBadge active={user.is_active} />
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <RoleBadge role={user.role} />
                    <span className="text-xs text-muted-foreground tabular-nums">
                      Dibuat {formatWibDateShort(user.created_at)}
                    </span>
                  </div>

                  <UserActionsMenu
                    user={user}
                    triggerLabel="Kelola Akun"
                    triggerClassName="mt-3 h-11 w-full"
                    onEdit={openEdit}
                    onReset={setResetTarget}
                    onToggle={handleRequestToggle}
                  />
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
              navigate({ page: next }, next < page ? "prev" : "next")
            }
            itemLabel="pengguna"
            pending={paginationPending}
          />
        ) : null}
      </div>

      {formOpen ? (
        <UserFormDialog
          mode={formMode}
          user={editing}
          onClose={() => setFormOpen(false)}
        />
      ) : null}

      <ResetPasswordDialog target={resetTarget} onClose={() => setResetTarget(null)} />

      <AlertDialog
        open={toggleTarget !== null}
        onOpenChange={(open) => {
          if (!open && !togglePending) setToggleTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {toggleTarget?.is_active
                ? `Nonaktifkan akun ${toggleTarget.full_name}?`
                : `Aktifkan kembali akun ${toggleTarget?.full_name}?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {toggleTarget?.is_active
                ? `Akun @${toggleTarget.username} tidak dapat masuk lagi dan tidak dihitung sebagai Admin aktif. Riwayat transaksi yang pernah dicatat tetap utuh, dan akun dapat diaktifkan kembali kapan saja.`
                : `Akun @${toggleTarget?.username} akan kembali aktif dengan peran ${toggleTarget ? ROLE_LABEL[toggleTarget.role] : ""} dan dapat masuk ke aplikasi.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={togglePending}>Batal</AlertDialogCancel>
            <Button
              type="button"
              variant={toggleTarget?.is_active ? "destructive" : "default"}
              className={
                toggleTarget?.is_active
                  ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  : undefined
              }
              disabled={togglePending}
              aria-busy={togglePending}
              onClick={() => void handleToggleConfirm()}
            >
              {togglePending ? (
                <Loader2 className="animate-spin" aria-hidden="true" />
              ) : toggleTarget?.is_active ? (
                <PowerOff aria-hidden="true" />
              ) : (
                <Power aria-hidden="true" />
              )}
              {togglePending
                ? toggleTarget?.is_active
                  ? "Menonaktifkan…"
                  : "Mengaktifkan…"
                : toggleTarget?.is_active
                  ? "Nonaktifkan Akun"
                  : "Aktifkan Akun"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function UserActionsMenu({
  user,
  triggerLabel,
  triggerClassName,
  onEdit,
  onReset,
  onToggle,
}: {
  user: User;
  triggerLabel: string;
  triggerClassName?: string;
  onEdit: (user: User) => void;
  onReset: (user: User) => void;
  onToggle: (user: User) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className={cn("gap-1.5", triggerClassName)}
          aria-label={`Kelola pengguna ${user.full_name}`}
        >
          <MoreHorizontal aria-hidden="true" />
          {triggerLabel}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="px-2 py-1.5 font-normal">
          <span className="block truncate text-xs font-semibold text-foreground">
            {user.full_name}
          </span>
          <span className="block truncate font-mono text-[11px] text-muted-foreground">
            @{user.username}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem className="gap-2 py-2.5" onSelect={() => onEdit(user)}>
          <Pencil aria-hidden="true" />
          Edit Profil
        </DropdownMenuItem>
        <DropdownMenuItem className="gap-2 py-2.5" onSelect={() => onReset(user)}>
          <KeyRound aria-hidden="true" />
          Reset Password
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {user.is_active ? (
          <DropdownMenuItem
            variant="destructive"
            className="gap-2 py-2.5"
            onSelect={(event) => {
              event.preventDefault();
              onToggle(user);
            }}
          >
            <PowerOff aria-hidden="true" />
            Nonaktifkan Akun
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem
            className="gap-2 py-2.5"
            onSelect={(event) => {
              event.preventDefault();
              onToggle(user);
            }}
          >
            <Power aria-hidden="true" />
            Aktifkan Akun
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
