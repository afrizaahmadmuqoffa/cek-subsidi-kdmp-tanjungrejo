"use server";

import type { ActionResult } from "@/lib/action-result";
import { getActionActor } from "@/lib/auth/session";
import { updateCitizenName } from "@/lib/queries/citizens";
import type { Citizen } from "@/lib/types";

export async function updateCitizenNameAction(
  nik: string,
  fullName: string,
): Promise<ActionResult<Citizen>> {
  const actor = await getActionActor("ADMIN");
  if (!actor.ok) return actor;
  try {
    return await updateCitizenName(actor.user, nik, fullName);
  } catch {
    return { ok: false, error: "Koneksi terputus saat memperbarui nama warga. Coba lagi." };
  }
}
