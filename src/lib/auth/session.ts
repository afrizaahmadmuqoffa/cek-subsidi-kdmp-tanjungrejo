import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { queryRows } from "@/lib/db";
import type { Role, SessionUser } from "@/lib/types";

interface UserRow {
  id: string;
  full_name: string;
  username: string;
  role: Role;
  is_active: boolean;
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;
  const rows = await queryRows<UserRow>(
    "SELECT id, full_name, username, role, is_active FROM users WHERE id = $1 LIMIT 1",
    [id],
  );
  const user = rows[0];
  if (!user || !user.is_active) return null;
  return {
    id: user.id,
    full_name: user.full_name,
    username: user.username,
    role: user.role,
  };
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/cek-kuota");
  return user;
}

export async function getActionActor(
  requiredRole?: Role,
): Promise<{ ok: true; user: SessionUser } | { ok: false; error: string }> {
  let user: SessionUser | null;
  try {
    user = await getSessionUser();
  } catch {
    return { ok: false, error: "Koneksi terputus. Periksa jaringan lalu coba lagi." };
  }
  if (!user) return { ok: false, error: "Sesi tidak aktif. Silakan masuk kembali." };
  if (requiredRole && user.role !== requiredRole) {
    return { ok: false, error: "Akses ditolak. Operasi ini khusus Admin." };
  }
  return { ok: true, user };
}

export function landingPathFor(role: Role): "/dashboard" | "/cek-kuota" {
  return role === "ADMIN" ? "/dashboard" : "/cek-kuota";
}
