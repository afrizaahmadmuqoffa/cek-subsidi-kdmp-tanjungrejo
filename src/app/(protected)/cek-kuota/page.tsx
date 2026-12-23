import type { Metadata } from "next";
import { CekKuotaClient } from "@/components/cek-kuota/cek-kuota-client";
import { requireUser } from "@/lib/auth/session";
import { getActiveProductCount } from "@/lib/queries/quota";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Cek Kuota",
};

export default async function CekKuotaPage() {
  await requireUser();
  const activeProductCount = await getActiveProductCount();
  return <CekKuotaClient activeProductCount={activeProductCount} />;
}
