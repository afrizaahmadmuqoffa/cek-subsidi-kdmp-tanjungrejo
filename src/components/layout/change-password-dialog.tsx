"use client";

import { Loader2 } from "lucide-react";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import { changePasswordAction } from "@/app/actions/user.actions";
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
import { passwordChangeSchema } from "@/lib/validators";

interface FieldErrors {
  current_password?: string;
  password?: string;
  confirm_password?: string;
}

export function ChangePasswordDialog({ onClose }: { onClose: () => void }) {
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const parsed = passwordChangeSchema.safeParse({
      current_password: current,
      password,
      confirm_password: confirm,
    });
    if (!parsed.success) {
      const next: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (
          (key === "current_password" || key === "password" || key === "confirm_password") &&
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
    try {
      const result = await changePasswordAction(parsed.data);
      if (!result.ok) {
        if (result.fieldErrors) setErrors(result.fieldErrors as FieldErrors);
        toast.error(result.error);
        return;
      }
      toast.success("Password berhasil diperbarui. Gunakan password baru saat masuk berikutnya.");
      onClose();
    } catch {
      toast.error("Koneksi terputus saat menyimpan password. Coba lagi.");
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
      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSubmit} noValidate className="grid gap-4">
          <DialogHeader>
            <DialogTitle>Ganti Password</DialogTitle>
            <DialogDescription>
              Perbarui password akun Anda. Password lama tidak dapat digunakan setelah perubahan
              disimpan.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="change-current">Password Saat Ini</Label>
              <PasswordInput
                id="change-current"
                autoFocus
                autoComplete="current-password"
                value={current}
                onChange={(event) => {
                  setCurrent(event.target.value);
                  if (errors.current_password) {
                    setErrors((prev) => ({ ...prev, current_password: undefined }));
                  }
                }}
                aria-invalid={Boolean(errors.current_password)}
                aria-describedby={errors.current_password ? "change-current-error" : undefined}
              />
              {errors.current_password ? (
                <p id="change-current-error" role="alert" className="text-xs text-danger">
                  {errors.current_password}
                </p>
              ) : null}
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="change-new">Password Baru</Label>
              <PasswordInput
                id="change-new"
                autoComplete="new-password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
                }}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? "change-new-error" : "change-new-hint"}
              />
              {errors.password ? (
                <p id="change-new-error" role="alert" className="text-xs text-danger">
                  {errors.password}
                </p>
              ) : (
                <p id="change-new-hint" className="text-xs text-muted-foreground">
                  Minimal 8 karakter.
                </p>
              )}
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="change-confirm">Ulangi Password Baru</Label>
              <PasswordInput
                id="change-confirm"
                autoComplete="new-password"
                value={confirm}
                onChange={(event) => {
                  setConfirm(event.target.value);
                  if (errors.confirm_password) {
                    setErrors((prev) => ({ ...prev, confirm_password: undefined }));
                  }
                }}
                aria-invalid={Boolean(errors.confirm_password)}
                aria-describedby={errors.confirm_password ? "change-confirm-error" : undefined}
              />
              {errors.confirm_password ? (
                <p id="change-confirm-error" role="alert" className="text-xs text-danger">
                  {errors.confirm_password}
                </p>
              ) : null}
            </div>
          </div>

          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={pending}>
                Batal
              </Button>
            </DialogClose>
            <Button type="submit" disabled={pending} aria-busy={pending}>
              {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
              {pending ? "Menyimpan…" : "Simpan Password"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
