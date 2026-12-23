"use server";

import type { ActionResult } from "@/lib/action-result";
import { getActionActor } from "@/lib/auth/session";
import {
  createProduct,
  setProductActive,
  updateProduct,
  type ProductFormInput,
} from "@/lib/queries/products";
import type { Product } from "@/lib/types";

export async function createProductAction(
  input: ProductFormInput,
): Promise<ActionResult<Product>> {
  const actor = await getActionActor("ADMIN");
  if (!actor.ok) return actor;
  try {
    return await createProduct(actor.user, input);
  } catch {
    return { ok: false, error: "Koneksi terputus saat menyimpan produk. Coba lagi." };
  }
}

export async function updateProductAction(
  productId: string,
  input: ProductFormInput,
): Promise<ActionResult<Product>> {
  const actor = await getActionActor("ADMIN");
  if (!actor.ok) return actor;
  try {
    return await updateProduct(actor.user, productId, input);
  } catch {
    return { ok: false, error: "Koneksi terputus saat memperbarui produk. Coba lagi." };
  }
}

export async function setProductActiveAction(
  productId: string,
  active: boolean,
): Promise<ActionResult<Product>> {
  const actor = await getActionActor("ADMIN");
  if (!actor.ok) return actor;
  try {
    return await setProductActive(actor.user, productId, active);
  } catch {
    return { ok: false, error: "Koneksi terputus saat mengubah status produk. Coba lagi." };
  }
}
