"use client";

import { CircleAlert, Info, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import { updateCitizenNameAction } from "@/app/actions/citizen.actions";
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
import { formatNik } from "@/lib/nik";
import type { Citizen } from "@/lib/types";
import { citizenNameSchema } from "@/lib/validators";

export function EditCitizenNameDialog({
  citizen,
  onClose,
}: {
  citizen: Citizen | null;
  onClose: () => void;
}) {
  if (!citizen) return null;
  return <EditCitizenNameInner key={citizen.nik} citizen={citizen} onClose={onClose} />;
}

function EditCitizenNameInner({
  citizen,
  onClose,
}: {
  citizen: Citizen;
  onClose: () => void;
}) {
  const router = useRouter();
  const [name, setName] = useState(citizen.full_name);
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const unchanged = name.trim() === citizen.full_name;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setFormError(null);
    const parsed = citizenNameSchema.safeParse(name);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Nama lengkap tidak valid.");
      return;
    }
    setError(null);
    setPending(true);
    try {
      const result = await updateCitizenNameAction(citizen.nik, parsed.data);
      if (!result.ok) {
        setFormError(result.error);
        return;
      }
      toast.success(`Nama warga diperbarui menjadi ${result.data.full_name}.`);
      onClose();
      router.refresh();
    } catch {
      setFormError("Koneksi terputus saat memperbarui nama warga. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !pending) onClose();
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={handleSubmit} noValidate className="grid gap-4">
          <DialogHeader>
            <DialogTitle>Edit Nama Warga</DialogTitle>
            <DialogDescription>
              Perbaiki ejaan nama lengkap warga. Perubahan nama tercatat di Audit Log.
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

          <div className="grid gap-1.5">
            <Label htmlFor="citizen-nik">NIK</Label>
            <Input
              id="citizen-nik"
              value={formatNik(citizen.nik)}
              disabled
              readOnly
              className="font-semibold tracking-wide tabular-nums"
            />
            <div className="mt-1 flex items-start gap-2 rounded-lg bg-muted/70 px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
              <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              <p>
                NIK adalah identitas utama dan tidak dapat diubah. Jika terjadi salah input NIK,
                batalkan (void) transaksi terkait lalu catat ulang dengan NIK yang benar.
              </p>
            </div>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="citizen-name">
              Nama Lengkap <span className="text-danger">*</span>
            </Label>
            <Input
              id="citizen-name"
              autoFocus
              autoComplete="off"
              maxLength={100}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                if (error) setError(null);
              }}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "citizen-name-error" : "citizen-name-hint"}
              className="h-11 sm:h-10"
            />
            {error ? (
              <p id="citizen-name-error" role="alert" className="text-xs font-medium text-danger">
                {error}
              </p>
            ) : (
              <p id="citizen-name-hint" className="text-xs text-muted-foreground">
                2–100 karakter. NIK tetap {formatNik(citizen.nik)}.
              </p>
            )}
          </div>

          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={pending}>
                Batal
              </Button>
            </DialogClose>
            <Button type="submit" disabled={pending || unchanged} aria-busy={pending}>
              {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
              {pending ? "Menyimpan…" : "Simpan Nama"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
