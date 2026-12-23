"use client";

import { AlertTriangle, Ban, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import { voidTransactionAction } from "@/app/actions/transaction.actions";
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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatNik } from "@/lib/nik";
import type { Transaction } from "@/lib/types";
import { voidReasonSchema } from "@/lib/validators";

const MAX_REASON = 255;

export function VoidTransactionDialog({
  transaction,
  citizenName,
  onClose,
}: {
  transaction: Transaction | null;
  citizenName: string;
  onClose: () => void;
}) {
  if (!transaction) return null;
  return (
    <VoidTransactionDialogInner
      key={transaction.id}
      transaction={transaction}
      citizenName={citizenName}
      onClose={onClose}
    />
  );
}

function VoidTransactionDialogInner({
  transaction,
  citizenName,
  onClose,
}: {
  transaction: Transaction;
  citizenName: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setSubmitError(null);

    const parsed = voidReasonSchema.safeParse(reason);
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message ?? "Alasan pembatalan tidak valid.");
      return;
    }
    setFieldError(null);
    setPending(true);
    try {
      const result = await voidTransactionAction({
        transaction_id: transaction.id,
        reason: parsed.data,
      });
      if (!result.ok) {
        setSubmitError(result.error);
        return;
      }
      toast.success(`Transaksi ${transaction.transaction_code} dibatalkan. Kuota warga dikembalikan.`);
      onClose();
      router.refresh();
    } catch {
      setSubmitError("Koneksi terputus saat membatalkan transaksi. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next && !pending) onClose();
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={handleSubmit} noValidate className="grid gap-4">
          <DialogHeader>
            <div className="flex items-start gap-3 pr-8">
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-danger-bg text-danger">
                <AlertTriangle className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 space-y-1">
                <DialogTitle>Batalkan Transaksi?</DialogTitle>
                <DialogDescription>
                  Transaksi akan ditandai VOID dan tidak dapat diaktifkan kembali.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="rounded-lg border border-border bg-muted/50 p-3.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-foreground tabular-nums">
                {transaction.transaction_code}
              </span>
              <span className="text-muted-foreground">Kode transaksi</span>
            </div>
            <p className="mt-1.5 text-sm font-semibold text-foreground">{citizenName}</p>
            <p className="text-xs text-muted-foreground tabular-nums">
              NIK {formatNik(transaction.citizen_nik)}
            </p>
            <ul className="mt-2.5 space-y-1 border-t border-border pt-2.5">
              {transaction.items.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3">
                  <span className="text-foreground">{item.product_name_snapshot}</span>
                  <span className="font-semibold text-foreground tabular-nums">
                    {item.quantity} {item.unit_snapshot}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <p className="rounded-lg bg-danger-bg px-3 py-2.5 text-xs leading-relaxed font-medium text-danger">
            Seluruh item dalam transaksi ini akan dikembalikan kuotanya ke warga. Tindakan ini
            tercatat di Audit Log.
          </p>

          {submitError ? (
            <div
              role="alert"
              className="rounded-lg bg-danger-bg px-3 py-2.5 text-sm leading-relaxed font-medium text-danger"
            >
              {submitError}
            </div>
          ) : null}

          <div className="grid gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="void-reason">
                Alasan Pembatalan <span className="text-danger">*</span>
              </Label>
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {reason.length}/{MAX_REASON}
              </span>
            </div>
            <Textarea
              id="void-reason"
              autoFocus
              rows={3}
              maxLength={MAX_REASON}
              placeholder="Contoh: Salah input jumlah pembelian"
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                if (fieldError) setFieldError(null);
                if (submitError) setSubmitError(null);
              }}
              aria-invalid={Boolean(fieldError)}
              aria-describedby={fieldError ? "void-reason-error" : "void-reason-hint"}
              className="min-h-24"
            />
            {fieldError ? (
              <p id="void-reason-error" role="alert" className="text-xs font-medium text-danger">
                {fieldError}
              </p>
            ) : (
              <p id="void-reason-hint" className="text-xs text-muted-foreground">
                Wajib diisi, minimal 5 karakter. Jelaskan alasan agar mudah ditelusuri di Audit Log.
              </p>
            )}
          </div>

          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={pending}>
                Batal
              </Button>
            </DialogClose>
            <Button
              type="submit"
              disabled={pending}
              aria-busy={pending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {pending ? (
                <Loader2 className="animate-spin" aria-hidden="true" />
              ) : (
                <Ban aria-hidden="true" />
              )}
              {pending ? "Membatalkan…" : "Batalkan Transaksi"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
