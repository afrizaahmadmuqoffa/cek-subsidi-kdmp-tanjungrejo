"use server";

import type { ActionResult } from "@/lib/action-result";
import { getActionActor } from "@/lib/auth/session";
import { voidTransaction } from "@/lib/queries/transactions";
import { voidSchema } from "@/lib/validators";

export async function voidTransactionAction(input: {
  transaction_id: string;
  reason: string;
}): Promise<ActionResult<null>> {
  const actor = await getActionActor();
  if (!actor.ok) return actor;
  const parsed = voidSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Alasan pembatalan tidak valid." };
  }
  try {
    const result = await voidTransaction(actor.user, parsed.data.transaction_id, parsed.data.reason);
    return result.ok ? { ok: true, data: null } : result;
  } catch {
    return { ok: false, error: "Koneksi terputus saat membatalkan transaksi. Coba lagi." };
  }
}
