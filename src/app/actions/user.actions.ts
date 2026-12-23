"use server";

import type { ActionResult } from "@/lib/action-result";
import { getActionActor } from "@/lib/auth/session";
import {
  changeOwnPassword,
  createUser,
  resetUserPassword,
  setUserActive,
  updateUser,
} from "@/lib/queries/users";
import type { Role, User } from "@/lib/types";

export async function createUserAction(input: {
  full_name: string;
  username: string;
  role: Role;
  password: string;
}): Promise<ActionResult<User>> {
  const actor = await getActionActor("ADMIN");
  if (!actor.ok) return actor;
  try {
    return await createUser(actor.user, input);
  } catch {
    return { ok: false, error: "Koneksi terputus saat membuat akun. Coba lagi." };
  }
}

export async function updateUserAction(
  userId: string,
  input: { full_name: string; role: Role },
): Promise<ActionResult<User>> {
  const actor = await getActionActor("ADMIN");
  if (!actor.ok) return actor;
  try {
    return await updateUser(actor.user, userId, input);
  } catch {
    return { ok: false, error: "Koneksi terputus saat memperbarui akun. Coba lagi." };
  }
}

export async function resetUserPasswordAction(
  userId: string,
  input: { password: string; confirm_password: string },
): Promise<ActionResult<User>> {
  const actor = await getActionActor("ADMIN");
  if (!actor.ok) return actor;
  try {
    return await resetUserPassword(actor.user, userId, input);
  } catch {
    return { ok: false, error: "Koneksi terputus saat mereset password. Coba lagi." };
  }
}

export async function setUserActiveAction(
  userId: string,
  active: boolean,
): Promise<ActionResult<User>> {
  const actor = await getActionActor("ADMIN");
  if (!actor.ok) return actor;
  try {
    return await setUserActive(actor.user, userId, active);
  } catch {
    return { ok: false, error: "Koneksi terputus saat mengubah status akun. Coba lagi." };
  }
}

export async function changePasswordAction(input: {
  current_password: string;
  password: string;
  confirm_password: string;
}): Promise<ActionResult<null>> {
  const actor = await getActionActor();
  if (!actor.ok) return actor;
  try {
    return await changeOwnPassword(actor.user, input);
  } catch {
    return { ok: false, error: "Koneksi terputus saat mengubah password. Coba lagi." };
  }
}
