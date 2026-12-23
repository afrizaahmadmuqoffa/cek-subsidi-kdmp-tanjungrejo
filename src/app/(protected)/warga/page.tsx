import type { Metadata } from "next";
import { WargaClient } from "@/components/warga/warga-client";
import { requireAdmin } from "@/lib/auth/session";
import { listCitizens } from "@/lib/queries/citizens";
import { parsePageNumber } from "@/lib/queries/shared";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Warga",
};

export default async function WargaPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const search = typeof params.q === "string" ? params.q : "";
  const page = parsePageNumber(params.page);
  const data = await listCitizens({ search, page });
  return (
    <WargaClient
      rows={data.rows}
      total={data.total}
      totalAll={data.totalAll}
      page={data.page}
      search={search}
    />
  );
}
