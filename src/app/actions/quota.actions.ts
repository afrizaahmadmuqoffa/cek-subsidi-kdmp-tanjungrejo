"use server";

import type { ActionResult } from "@/lib/action-result";
import { getActionActor } from "@/lib/auth/session";
import { getQuotaOverview, type QuotaOverview } from "@/lib/queries/quota";
import { createTransaction, type SaveTransactionInput } from "@/lib/queries/transactions";
import type { Transaction } from "@/lib/types";
import { nikField } from "@/lib/validators";

export async function checkQuotaAction(nikRaw: string): Promise<ActionResult<QuotaOverview>> {
  const actor = await getActionActor();
  if (!actor.ok) return actor;
  const parsed = nikField.safeParse(nikRaw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "NIK tidak valid." };
  }
  try {
    return { ok: true, data: await getQuotaOverview(parsed.data) };
  } catch {
    return { ok: false, error: "Koneksi terputus saat memeriksa kuota. Coba lagi." };
  }
}

export async function saveTransactionAction(
  input: SaveTransactionInput,
): Promise<ActionResult<{ transaction: Transaction; citizenCreated: boolean; overview: QuotaOverview }>> {
  const actor = await getActionActor();
  if (!actor.ok) return actor;
  try {
    const saved = await createTransaction(actor.user, input);
    if (!saved.ok) return saved;
    const overview = await getQuotaOverview(saved.data.transaction.citizen_nik);
    return { ok: true, data: { ...saved.data, overview } };
  } catch {
    return { ok: false, error: "Koneksi terputus saat menyimpan transaksi. Input tetap di layar; coba lagi." };
  }
}
