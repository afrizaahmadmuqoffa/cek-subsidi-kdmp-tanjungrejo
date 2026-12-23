import type { Metadata } from "next";
import { PenggunaClient } from "@/components/pengguna/pengguna-client";
import { requireAdmin } from "@/lib/auth/session";
import { listAllUsers, listUsers, type UserFilters } from "@/lib/queries/users";
import { parsePageNumber } from "@/lib/queries/shared";
import type { Role } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pengguna",
};

export default async function PenggunaPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; role?: string; status?: string; page?: string }>;
}) {
  const actor = await requireAdmin();
  const params = await searchParams;
  const search = typeof params.q === "string" ? params.q : "";
  const role: UserFilters["role"] =
    params.role === "ADMIN" || params.role === "PETUGAS" ? params.role : "ALL";
  const status: UserFilters["status"] =
    params.status === "ACTIVE" || params.status === "INACTIVE" ? params.status : "ALL";
  const page = parsePageNumber(params.page);
  const data = await listUsers({ search, role: role as "ALL" | Role, status, page });
  const allUsers = await listAllUsers();
  return (
    <PenggunaClient
      actor={actor}
      rows={data.rows}
      total={data.total}
      totalAll={data.totalAll}
      page={data.page}
      search={search}
      roleFilter={role as "ALL" | Role}
      statusFilter={status as "ALL" | "ACTIVE" | "INACTIVE"}
      allUsers={allUsers}
    />
  );
}
