"use client";

import { CircleAlert, Info, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import { createProductAction, updateProductAction } from "@/app/actions/product.actions";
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
import { PERIOD_LABEL, PERIOD_RESET_HINT } from "@/lib/labels";
import type { Product, QuotaPeriod } from "@/lib/types";
import { productFormSchema } from "@/lib/validators";

interface FieldErrors {
  name?: string;
  unit?: string;
  max_quota?: string;
  period_type?: string;
}

const PERIODS: QuotaPeriod[] = ["DAILY", "WEEKLY", "MONTHLY"];

export function ProductFormDialog({
  mode,
  product,
  onClose,
}: {
  mode: "create" | "edit";
  product: Product | null;
  onClose: () => void;
}) {
  const router = useRouter();
  const [name, setName] = useState(() => (mode === "edit" && product ? product.name : ""));
  const [unit, setUnit] = useState(() => (mode === "edit" && product ? product.unit : ""));
  const [maxQuota, setMaxQuota] = useState(() =>
    mode === "edit" && product ? String(product.max_quota) : "4",
  );
  const [periodType, setPeriodType] = useState<QuotaPeriod>(() =>
    mode === "edit" && product ? product.period_type : "WEEKLY",
  );
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setFormError(null);

    const parsed = productFormSchema.safeParse({
      name,
      unit,
      max_quota: maxQuota,
      period_type: periodType,
    });
    if (!parsed.success) {
      const next: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (
          (key === "name" || key === "unit" || key === "max_quota" || key === "period_type") &&
          !next[key]
        ) {
          next[key] = issue.message;
        }
      }
      setErrors(next);
      return;
    }

    setErrors({});
    setPending(true);
    const input = {
      name,
      unit,
      max_quota: maxQuota,
      period_type: periodType,
    };
    try {
      const result =
        mode === "create"
          ? await createProductAction(input)
          : await updateProductAction(product!.id, input);
      if (!result.ok) {
        if (result.fieldErrors) setErrors(result.fieldErrors as FieldErrors);
        else setFormError(result.error);
        return;
      }
      toast.success(
        mode === "create"
          ? `Produk ${result.data.name} ditambahkan dan langsung aktif.`
          : `Perubahan produk ${result.data.name} disimpan.`,
      );
      onClose();
      router.refresh();
    } catch {
      setFormError("Koneksi terputus saat menyimpan produk. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  const isEdit = mode === "edit";

  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next && !pending) onClose();
      }}
    >
      <DialogContent className="sm:max-w-xl">
        <form onSubmit={handleSubmit} noValidate className="grid gap-4">
          <DialogHeader>
            <DialogTitle>{isEdit ? "Edit Produk" : "Tambah Produk"}</DialogTitle>
            <DialogDescription>
              {isEdit
                ? "Perbarui nama, satuan, aturan kuota, atau periode reset. Urutan tampil otomatis dan tidak diubah. Perubahan kuota dan periode tercatat di Audit Log."
                : "Produk baru langsung aktif dan otomatis masuk paling akhir di layar Cek Kuota."}
            </DialogDescription>
          </DialogHeader>

          {formError ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg bg-danger-bg px-3 py-2.5 text-sm font-medium text-danger"
            >
              <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          ) : null}

          <div className="grid gap-4">
            <div className="grid gap-1.5">
              <Label htmlFor="product-name">
                Nama Produk <span className="text-danger">*</span>
              </Label>
              <Input
                id="product-name"
                autoFocus
                autoComplete="off"
                maxLength={100}
                placeholder="Contoh: Minyakita"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                }}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? "product-name-error" : "product-name-hint"}
              />
              {errors.name ? (
                <p id="product-name-error" role="alert" className="text-xs font-medium text-danger">
                  {errors.name}
                </p>
              ) : (
                <p id="product-name-hint" className="text-xs text-muted-foreground">
                  2–100 karakter dan harus unik (tidak membedakan huruf besar/kecil).
                </p>
              )}
            </div>

            <div className="grid content-start gap-4">
              <div className="grid gap-1.5">
                <Label htmlFor="product-quota">
                  Batas Kuota <span className="text-danger">*</span>
                </Label>
                <Input
                  id="product-quota"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={4}
                  placeholder="4"
                  value={maxQuota}
                  onChange={(event) => {
                    setMaxQuota(event.target.value.replace(/\D/g, "").slice(0, 4));
                    if (errors.max_quota) setErrors((prev) => ({ ...prev, max_quota: undefined }));
                  }}
                  aria-invalid={Boolean(errors.max_quota)}
                  aria-describedby={errors.max_quota ? "product-quota-error" : "product-quota-hint"}
                  className="tabular-nums"
                />
                {errors.max_quota ? (
                  <p id="product-quota-error" role="alert" className="text-xs font-medium text-danger">
                    {errors.max_quota}
                  </p>
                ) : (
                  <p id="product-quota-hint" className="text-xs text-muted-foreground">
                    Bilangan bulat 1–1000 per warga dalam satu periode.
                  </p>
                )}
              </div>

              <div className="grid gap-1.5">
                <Label htmlFor="product-unit">
                  Satuan <span className="text-danger">*</span>
                </Label>
                <Input
                  id="product-unit"
                  autoComplete="off"
                  maxLength={30}
                  placeholder="Contoh: liter, kg, tabung"
                  value={unit}
                  onChange={(event) => {
                    setUnit(event.target.value);
                    if (errors.unit) setErrors((prev) => ({ ...prev, unit: undefined }));
                  }}
                  aria-invalid={Boolean(errors.unit)}
                  aria-describedby={errors.unit ? "product-unit-error" : undefined}
                />
                {errors.unit ? (
                  <p id="product-unit-error" role="alert" className="text-xs font-medium text-danger">
                    {errors.unit}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="product-period">
                Periode Reset <span className="text-danger">*</span>
              </Label>
              <Select
                value={periodType}
                onValueChange={(value) => setPeriodType(value as QuotaPeriod)}
              >
                <SelectTrigger id="product-period" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PERIODS.map((period) => (
                    <SelectItem key={period} value={period}>
                      {PERIOD_LABEL[period]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">{PERIOD_RESET_HINT[periodType]}</p>
            </div>
          </div>

          {isEdit ? (
            <div className="flex gap-2.5 rounded-lg bg-muted/70 px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <p>
                Menurunkan batas kuota langsung berlaku untuk periode berjalan. Sisa kuota warga
                dihitung ulang dan tidak pernah bernilai negatif.
              </p>
            </div>
          ) : null}

          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={pending}>
                Batal
              </Button>
            </DialogClose>
            <Button type="submit" disabled={pending} aria-busy={pending}>
              {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
              {pending
                ? "Menyimpan…"
                : isEdit
                  ? "Simpan Perubahan"
                  : "Tambah Produk"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
