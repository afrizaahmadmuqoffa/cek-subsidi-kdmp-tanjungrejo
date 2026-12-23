import type { Metadata } from "next";
import { ProdukClient } from "@/components/produk/produk-client";
import { requireAdmin } from "@/lib/auth/session";
import { listProducts } from "@/lib/queries/products";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Produk",
};

export default async function ProdukPage() {
  await requireAdmin();
  const products = await listProducts();
  return <ProdukClient products={products} />;
}
