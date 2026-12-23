"use client";

import {
  Loader2,
  Package,
  Pencil,
  Plus,
  Power,
  PowerOff,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { setProductActiveAction } from "@/app/actions/product.actions";
import { ProductFormDialog } from "@/components/produk/product-form-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeading } from "@/components/shared/page-heading";
import { UserActiveBadge } from "@/components/shared/status-badges";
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
import { PERIOD_LABEL, PERIOD_RESET_HINT } from "@/lib/labels";
import { quotaRuleLabel, sortProducts } from "@/lib/quota";
import type { Product } from "@/lib/types";
import { formatWibDateShort } from "@/lib/wib";
import { cn } from "@/lib/utils";

type StatusTab = "ALL" | "ACTIVE" | "INACTIVE";

export function ProdukClient({ products }: { products: Product[] }) {
  const router = useRouter();
  const [tab, setTab] = useState<StatusTab>("ALL");
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<"create" | "edit">("create");
  const [editing, setEditing] = useState<Product | null>(null);
  const [toggleTarget, setToggleTarget] = useState<Product | null>(null);
  const [togglePending, setTogglePending] = useState(false);

  const allProducts = useMemo(() => sortProducts(products), [products]);
  const activeCount = allProducts.filter((p) => p.is_active).length;
  const inactiveCount = allProducts.length - activeCount;
  const filtered = allProducts.filter((p) =>
    tab === "ALL" ? true : tab === "ACTIVE" ? p.is_active : !p.is_active,
  );

  const headingDescription =
    "Atur produk bersubsidi, satuan, dan batas kuota per periode.";

  function openCreate() {
    setFormMode("create");
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(product: Product) {
    setFormMode("edit");
    setEditing(product);
    setFormOpen(true);
  }

  async function handleToggleConfirm() {
    if (!toggleTarget || togglePending) return;
    const target = toggleTarget;
    const nextActive = !target.is_active;
    setTogglePending(true);
    try {
      const result = await setProductActiveAction(target.id, nextActive);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(
        nextActive
          ? `Produk ${target.name} diaktifkan kembali dan tampil di Cek Kuota.`
          : `Produk ${target.name} dinonaktifkan. Riwayat dan laporan tetap tersimpan.`,
      );
      setToggleTarget(null);
      router.refresh();
    } catch {
      toast.error("Koneksi terputus saat mengubah status produk. Coba lagi.");
    } finally {
      setTogglePending(false);
    }
  }

  const tabs: Array<{ value: StatusTab; label: string; count: number }> = [
    { value: "ALL", label: "Semua", count: allProducts.length },
    { value: "ACTIVE", label: "Aktif", count: activeCount },
    { value: "INACTIVE", label: "Nonaktif", count: inactiveCount },
  ];

  return (
    <div className="space-y-6">
      <PageHeading
        title="Kelola produk & aturan kuota"
        description={headingDescription}
        actions={
          <Button type="button" onClick={openCreate}>
            <Plus aria-hidden="true" />
            Tambah Produk
          </Button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="group"
          aria-label="Filter status produk"
          className="inline-flex w-fit rounded-lg bg-muted p-1"
        >
          {tabs.map((item) => {
            const active = tab === item.value;
            return (
              <button
                key={item.value}
                type="button"
                aria-pressed={active}
                onClick={() => setTab(item.value)}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-xs font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/60 sm:h-8",
                  active
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {item.label}
                <span
                  className={cn(
                    "rounded px-1.5 py-0.5 text-[10px] tabular-nums",
                    active ? "bg-primary/10 text-primary" : "bg-background/70 text-muted-foreground",
                  )}
                >
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>
        <p className="text-xs text-muted-foreground">
          {activeCount} produk aktif · {inactiveCount} nonaktif
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 sm:px-5">
          <h2 className="text-sm font-semibold">Daftar produk</h2>
          <p className="text-xs text-muted-foreground tabular-nums">
            {filtered.length} dari {allProducts.length} produk
          </p>
        </div>

        {filtered.length === 0 ? (
          <div className="p-4 sm:p-6">
            {allProducts.length === 0 ? (
              <EmptyState
                icon={Package}
                title="Belum ada produk bersubsidi"
                description="Tambahkan produk pertama agar petugas dapat mencatat penyaluran di layar Cek Kuota."
                action={
                  <Button type="button" onClick={openCreate}>
                    <Plus aria-hidden="true" />
                    Tambah Produk
                  </Button>
                }
                className="border-0 bg-transparent py-8"
              />
            ) : (
              <EmptyState
                icon={Package}
                title={tab === "ACTIVE" ? "Tidak ada produk aktif" : "Tidak ada produk nonaktif"}
                description={
                  tab === "ACTIVE"
                    ? "Semua produk sedang nonaktif sehingga layar Cek Kuota menampilkan peringatan. Aktifkan kembali produk yang masih disalurkan."
                    : "Semua produk saat ini aktif dan tampil di layar Cek Kuota."
                }
                action={
                  <Button type="button" variant="outline" onClick={() => setTab("ALL")}>
                    Tampilkan Semua Produk
                  </Button>
                }
                className="border-0 bg-transparent py-8"
              />
            )}
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[900px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50 text-xs text-muted-foreground">
                    <th scope="col" className="w-20 py-2.5 pr-3 pl-5 font-semibold">Urutan</th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">Nama Produk</th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">Aturan Kuota</th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">Status</th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">Diperbarui</th>
                    <th scope="col" className="py-2.5 pr-5 pl-3 text-right font-semibold">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.map((product) => (
                    <tr
                      key={product.id}
                      className={cn(
                        "align-top transition-colors hover:bg-muted/35",
                        !product.is_active && "bg-muted/20",
                      )}
                    >
                      <td className="py-3.5 pr-3 pl-5 text-sm font-semibold text-muted-foreground tabular-nums">
                        {product.display_order}
                      </td>
                      <td className="px-3 py-3.5">
                        <span className="block text-[13px] font-semibold">{product.name}</span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          Satuan: {product.unit}
                        </span>
                      </td>
                      <td className="px-3 py-3.5">
                        <span className="block text-[13px] font-medium">
                          {quotaRuleLabel(product)}
                        </span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          {PERIOD_LABEL[product.period_type]} · {PERIOD_RESET_HINT[product.period_type]}
                        </span>
                      </td>
                      <td className="px-3 py-3.5">
                        <UserActiveBadge active={product.is_active} />
                      </td>
                      <td className="px-3 py-3.5 text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                        {formatWibDateShort(product.updated_at)}
                      </td>
                      <td className="py-3 pr-5 pl-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => openEdit(product)}
                            aria-label={`Edit produk ${product.name}`}
                          >
                            <Pencil aria-hidden="true" />
                            Edit
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setToggleTarget(product)}
                            aria-label={
                              product.is_active
                                ? `Nonaktifkan produk ${product.name}`
                                : `Aktifkan produk ${product.name}`
                            }
                          >
                            {product.is_active ? (
                              <PowerOff aria-hidden="true" />
                            ) : (
                              <Power aria-hidden="true" />
                            )}
                            {product.is_active ? "Nonaktifkan" : "Aktifkan"}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-border md:hidden">
              {filtered.map((product) => (
                <li
                  key={product.id}
                  className={cn("p-4", !product.is_active && "bg-muted/20")}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[15px] font-semibold">{product.name}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Urutan {product.display_order} · Satuan {product.unit}
                      </p>
                    </div>
                    <UserActiveBadge active={product.is_active} />
                  </div>

                  <div className="mt-3 rounded-lg bg-muted/60 px-3 py-2.5">
                    <p className="text-sm font-medium">{quotaRuleLabel(product)}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                      {PERIOD_LABEL[product.period_type]} · {PERIOD_RESET_HINT[product.period_type]}
                    </p>
                  </div>

                  <p className="mt-2.5 text-xs text-muted-foreground tabular-nums">
                    Diperbarui {formatWibDateShort(product.updated_at)}
                  </p>

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      className="h-11"
                      onClick={() => openEdit(product)}
                      aria-label={`Edit produk ${product.name}`}
                    >
                      <Pencil aria-hidden="true" />
                      Edit
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="h-11"
                      onClick={() => setToggleTarget(product)}
                      aria-label={
                        product.is_active
                          ? `Nonaktifkan produk ${product.name}`
                          : `Aktifkan produk ${product.name}`
                      }
                    >
                      {product.is_active ? (
                        <PowerOff aria-hidden="true" />
                      ) : (
                        <Power aria-hidden="true" />
                      )}
                      {product.is_active ? "Nonaktifkan" : "Aktifkan"}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      {formOpen ? (
        <ProductFormDialog
          mode={formMode}
          product={editing}
          onClose={() => setFormOpen(false)}
        />
      ) : null}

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
                ? `Nonaktifkan ${toggleTarget.name}?`
                : `Aktifkan kembali ${toggleTarget?.name}?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {toggleTarget?.is_active
                ? "Produk akan hilang dari layar Cek Kuota dan tidak dapat dicatat pada transaksi baru. Riwayat transaksi, perhitungan kuota berjalan, dan laporan tetap utuh."
                : "Produk akan muncul lagi di layar Cek Kuota dengan aturan kuota saat ini. Warga dapat langsung mengambil sesuai sisa kuotanya."}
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
                  ? "Nonaktifkan Produk"
                  : "Aktifkan Produk"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
