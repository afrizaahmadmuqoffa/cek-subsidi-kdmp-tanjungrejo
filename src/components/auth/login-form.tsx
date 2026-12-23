"use client";

import { ArrowRight, CircleAlert, Loader2 } from "lucide-react";
import { useActionState, useState } from "react";
import { loginAction, type LoginState } from "@/app/actions/auth";
import { PasswordInput } from "@/components/shared/password-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LoginForm() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [state, formAction, pending] = useActionState(loginAction, {} as LoginState);
  const fieldErrors = state?.fieldErrors ?? {};

  return (
    <main className="flex min-h-svh flex-col items-center justify-center bg-background px-5 py-8">
      <section className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-xs sm:p-8">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-semibold tracking-tight">Masuk ke akun Anda</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Gunakan akun yang diberikan Admin koperasi untuk mulai melayani loket.
          </p>
        </div>

        <form action={formAction} noValidate className="mt-6 grid gap-4">
          {state?.error ? (
            <div
              role="alert"
              aria-live="assertive"
              className="flex items-start gap-2.5 rounded-lg bg-danger-bg px-3 py-2.5 text-sm font-medium text-danger"
            >
              <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{state.error}</span>
            </div>
          ) : null}

          <div className="grid gap-1.5">
            <Label htmlFor="login-username">Username</Label>
            <Input
              id="login-username"
              name="username"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              autoFocus
              placeholder="Masukkan username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              aria-invalid={Boolean(fieldErrors.username)}
              aria-describedby={fieldErrors.username ? "login-username-error" : undefined}
              className="h-11 sm:h-10"
            />
            {fieldErrors.username ? (
              <p id="login-username-error" role="alert" className="text-xs text-danger">
                {fieldErrors.username}
              </p>
            ) : null}
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="login-password">Password</Label>
            <PasswordInput
              id="login-password"
              name="password"
              autoComplete="current-password"
              placeholder="Masukkan password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={fieldErrors.password ? "login-password-error" : undefined}
              className="h-11 sm:h-10"
            />
            {fieldErrors.password ? (
              <p id="login-password-error" role="alert" className="text-xs text-danger">
                {fieldErrors.password}
              </p>
            ) : null}
          </div>

          <Button
            type="submit"
            size="lg"
            className="mt-1 h-11 w-full"
            disabled={pending}
            aria-busy={pending}
          >
            {pending ? (
              <>
                <Loader2 className="animate-spin" aria-hidden="true" />
                Memeriksa…
              </>
            ) : (
              <>
                Masuk
                <ArrowRight aria-hidden="true" />
              </>
            )}
          </Button>
        </form>
      </section>

      <p className="mt-6 max-w-md text-center text-xs leading-relaxed text-muted-foreground">
        Belum punya akun? Hubungi Admin koperasi. Pendaftaran mandiri tidak tersedia.
      </p>
    </main>
  );
}
