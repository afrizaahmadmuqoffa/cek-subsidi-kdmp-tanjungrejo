"use client";

import { CircleAlert, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import { resetUserPasswordAction } from "@/app/actions/user.actions";
import { PasswordInput } from "@/components/shared/password-input";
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
import type { User } from "@/lib/types";
import { passwordResetSchema } from "@/lib/validators";

interface FieldErrors {
  password?: string;
  confirm_password?: string;
}

export function ResetPasswordDialog({
  target,
  onClose,
}: {
  target: User | null;
  onClose: () => void;
}) {
  if (!target) return null;
  return <ResetPasswordInner key={target.id} target={target} onClose={onClose} />;
}

function ResetPasswordInner({
  target,
  onClose,
}: {
  target: User;
  onClose: () => void;
}) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setFormError(null);
    const parsed = passwordResetSchema.safeParse({
      password,
      confirm_password: confirm,
    });
    if (!parsed.success) {
      const next: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if ((key === "password" || key === "confirm_password") && !next[key]) {
          next[key] = issue.message;
        }
      }
      setErrors(next);
      return;
    }
    setErrors({});
    setPending(true);
    try {
      const result = await resetUserPasswordAction(target.id, parsed.data);
      if (!result.ok) {
        setFormError(result.error);
        return;
      }
      toast.success(`Password untuk @${target.username} berhasil direset.`);
      onClose();
      router.refresh();
    } catch {
      setFormError("Koneksi terputus saat mereset password. Coba lagi.");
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
      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSubmit} noValidate className="grid gap-4">
          <DialogHeader>
            <DialogTitle>Reset Password</DialogTitle>
            <DialogDescription>
              Atur password baru untuk{" "}
              <span className="font-semibold text-foreground">{target.full_name}</span> (@
              {target.username}). Password lama langsung tidak berlaku.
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

          <div className="grid gap-3.5">
            <div className="grid gap-1.5">
              <Label htmlFor="reset-password">
                Password Baru <span className="text-danger">*</span>
              </Label>
              <PasswordInput
                id="reset-password"
                autoFocus
                autoComplete="new-password"
                placeholder="Minimal 8 karakter"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
                }}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? "reset-password-error" : "reset-password-hint"}
              />
              {errors.password ? (
                <p id="reset-password-error" role="alert" className="text-xs font-medium text-danger">
                  {errors.password}
                </p>
              ) : (
                <p id="reset-password-hint" className="text-xs text-muted-foreground">
                  Minimal 8 karakter. Password tidak pernah ditampilkan kembali setelah disimpan.
                </p>
              )}
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="reset-confirm">
                Ulangi Password Baru <span className="text-danger">*</span>
              </Label>
              <PasswordInput
                id="reset-confirm"
                autoComplete="new-password"
                placeholder="Ketik ulang password baru"
                value={confirm}
                onChange={(event) => {
                  setConfirm(event.target.value);
                  if (errors.confirm_password) {
                    setErrors((prev) => ({ ...prev, confirm_password: undefined }));
                  }
                }}
                aria-invalid={Boolean(errors.confirm_password)}
                aria-describedby={errors.confirm_password ? "reset-confirm-error" : undefined}
              />
              {errors.confirm_password ? (
                <p id="reset-confirm-error" role="alert" className="text-xs font-medium text-danger">
                  {errors.confirm_password}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex gap-2.5 rounded-lg bg-muted/70 px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
            <p>Sampaikan password baru langsung kepada pemilik akun.</p>
          </div>

          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={pending}>
                Batal
              </Button>
            </DialogClose>
            <Button type="submit" disabled={pending} aria-busy={pending}>
              {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
              {pending ? "Menyimpan…" : "Reset Password"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
