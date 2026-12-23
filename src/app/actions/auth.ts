"use server";

import { CredentialsSignin } from "next-auth";
import { redirect } from "next/navigation";
import { signIn, signOut } from "@/auth";
import { loginSchema } from "@/lib/validators";

export interface LoginState {
  error?: string;
  fieldErrors?: Partial<Record<"username" | "password", string>>;
  username?: string;
}

function loginErrorMessage(code: string | undefined): string {
  if (code === "inactive") return "Akun Anda tidak aktif. Hubungi Pengurus.";
  if (code === "rate_limited") {
    return "Terlalu banyak percobaan masuk. Coba lagi dalam 15 menit.";
  }
  return "Username atau password salah.";
}

export async function loginAction(
  _prev: LoginState | undefined,
  formData: FormData,
): Promise<LoginState> {
  const raw = {
    username: String(formData.get("username") ?? ""),
    password: String(formData.get("password") ?? ""),
  };
  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: LoginState["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if ((key === "username" || key === "password") && !fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return { fieldErrors, username: raw.username };
  }

  try {
    await signIn("credentials", {
      username: parsed.data.username,
      password: parsed.data.password,
      redirectTo: "/",
    });
  } catch (error) {
    if (error instanceof CredentialsSignin) {
      return { error: loginErrorMessage(error.code), username: raw.username };
    }
    throw error;
  }
  redirect("/");
}

export async function logoutAction(): Promise<void> {
  await signOut({ redirectTo: "/login" });
}
