"use client";

import { CircleAlert, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import { createUserAction, updateUserAction } from "@/app/actions/user.actions";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Role, User } from "@/lib/types";
import { userCreateSchema, userEditSchema } from "@/lib/validators";

interface FieldErrors {
  full_name?: string;
  username?: string;
  role?: string;
  password?: string;
}

const ROLE_ACCESS_HINT: Record<Role, string> = {
  ADMIN: "Akses penuh: dashboard, laporan, produk, warga, pengguna, dan audit log.",
  PETUGAS: "Akses loket: Cek Kuota dan Riwayat Transaksi.",
};

export function UserFormDialog({
  mode,
  user,
  onClose,
}: {
  mode: "create" | "edit";
  user: User | null;
  onClose: () => void;
}) {
  const router = useRouter();
  const [fullName, setFullName] = useState(() => (mode === "edit" && user ? user.full_name : ""));
  const [username, setUsername] = useState(() => (mode === "edit" && user ? user.username : ""));
  const [role, setRole] = useState<Role>(() => (mode === "edit" && user ? user.role : "PETUGAS"));
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const isEdit = mode === "edit";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setFormError(null);

    if (isEdit) {
      const parsed = userEditSchema.safeParse({ full_name: fullName, role });
      if (!parsed.success) {
        const next: FieldErrors = {};
        for (const issue of parsed.error.issues) {
          const key = issue.path[0];
          if ((key === "full_name" || key === "role") && !next[key]) next[key] = issue.message;
        }
        setErrors(next);
        return;
      }
      setErrors({});
      setPending(true);
      try {
        const result = await updateUserAction(user!.id, parsed.data);
        if (!result.ok) {
          if (result.fieldErrors) setErrors(result.fieldErrors as FieldErrors);
          else setFormError(result.error);
          return;
        }
        toast.success(`Profil @${result.data.username} diperbarui.`);
        onClose();
        router.refresh();
      } catch {
        setFormError("Koneksi terputus saat memperbarui akun. Coba lagi.");
      } finally {
        setPending(false);
      }
      return;
    }

    const parsed = userCreateSchema.safeParse({
      full_name: fullName,
      username,
      role,
      password,
    });
    if (!parsed.success) {
      const next: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (
          (key === "full_name" || key === "username" || key === "role" || key === "password") &&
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
      const result = await createUserAction(parsed.data);
      if (!result.ok) {
        if (result.fieldErrors) setErrors(result.fieldErrors as FieldErrors);
        else setFormError(result.error);
        return;
      }
      toast.success(`Akun @${result.data.username} berhasil dibuat dan dapat langsung masuk.`);
      onClose();
      router.refresh();
    } catch {
      setFormError("Koneksi terputus saat membuat akun. Coba lagi.");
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
            <DialogTitle>{isEdit ? "Edit Profil Pengguna" : "Tambah Pengguna"}</DialogTitle>
            <DialogDescription>
              {isEdit
                ? "Perbarui nama lengkap atau peran pengguna. Username tidak dapat diubah setelah akun dibuat."
                : "Buat akun untuk pengurus atau petugas loket. Akun langsung aktif setelah disimpan."}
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
              <Label htmlFor="user-full-name">
                Nama Lengkap <span className="text-danger">*</span>
              </Label>
              <Input
                id="user-full-name"
                autoFocus
                autoComplete="off"
                maxLength={100}
                placeholder="Contoh: Rudi Hartono"
                value={fullName}
                onChange={(event) => {
                  setFullName(event.target.value);
                  if (errors.full_name) setErrors((prev) => ({ ...prev, full_name: undefined }));
                }}
                aria-invalid={Boolean(errors.full_name)}
                aria-describedby={errors.full_name ? "user-full-name-error" : undefined}
              />
              {errors.full_name ? (
                <p id="user-full-name-error" role="alert" className="text-xs font-medium text-danger">
                  {errors.full_name}
                </p>
              ) : null}
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="user-username">
                Username <span className="text-danger">*</span>
              </Label>
              <Input
                id="user-username"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={30}
                disabled={isEdit}
                placeholder="Contoh: rudi.hartono"
                value={username}
                onChange={(event) => {
                  setUsername(event.target.value);
                  if (errors.username) setErrors((prev) => ({ ...prev, username: undefined }));
                }}
                aria-invalid={Boolean(errors.username)}
                aria-describedby={errors.username ? "user-username-error" : "user-username-hint"}
                className="font-mono text-[13px]"
              />
              {errors.username ? (
                <p id="user-username-error" role="alert" className="text-xs font-medium text-danger">
                  {errors.username}
                </p>
              ) : (
                <p id="user-username-hint" className="text-xs text-muted-foreground">
                  {isEdit
                    ? "Username adalah identitas masuk dan tidak dapat diubah."
                    : "3–30 karakter: huruf kecil, angka, titik, atau garis bawah; unik dan tanpa spasi."}
                </p>
              )}
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="user-role">
                Peran <span className="text-danger">*</span>
              </Label>
              <Select value={role} onValueChange={(value) => setRole(value as Role)}>
                <SelectTrigger id="user-role" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PETUGAS">Petugas</SelectItem>
                  <SelectItem value="ADMIN">Admin</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {ROLE_ACCESS_HINT[role]}
              </p>
              {isEdit ? (
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Sistem memerlukan minimal satu Admin aktif; penurunan peran Admin terakhir akan
                  ditolak.
                </p>
              ) : null}
            </div>

            {!isEdit ? (
              <div className="grid gap-1.5">
                <Label htmlFor="user-password">
                  Password Awal <span className="text-danger">*</span>
                </Label>
                <PasswordInput
                  id="user-password"
                  autoComplete="new-password"
                  placeholder="Minimal 8 karakter"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
                  }}
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? "user-password-error" : "user-password-hint"}
                />
                {errors.password ? (
                  <p id="user-password-error" role="alert" className="text-xs font-medium text-danger">
                    {errors.password}
                  </p>
                ) : (
                  <p id="user-password-hint" className="text-xs text-muted-foreground">
                    Minimal 8 karakter. Password tidak ditampilkan kembali setelah disimpan dan
                    dapat direset Admin kapan saja.
                  </p>
                )}
              </div>
            ) : null}
          </div>

          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={pending}>
                Batal
              </Button>
            </DialogClose>
            <Button type="submit" disabled={pending} aria-busy={pending}>
              {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
              {pending ? "Menyimpan…" : isEdit ? "Simpan Perubahan" : "Tambah Pengguna"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
