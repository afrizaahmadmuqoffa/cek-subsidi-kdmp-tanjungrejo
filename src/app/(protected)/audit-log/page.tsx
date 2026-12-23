import type { Metadata } from "next";
import { AuditLogClient } from "@/components/audit-log/audit-log-client";
import { requireAdmin } from "@/lib/auth/session";
import type { AuditCategory } from "@/lib/labels";
import { listAuditLogs } from "@/lib/queries/audit";
import { parsePageNumber } from "@/lib/queries/shared";
import { listAllUsers } from "@/lib/queries/users";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Audit Log",
};

const CATEGORIES: AuditCategory[] = ["void", "product", "user", "citizen"];

export default async function AuditLogPage({
  searchParams,
}: {
  searchParams: Promise<{
    category?: string;
    actor?: string;
    start?: string;
    end?: string;
    page?: string;
  }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const category = CATEGORIES.includes(params.category as AuditCategory)
    ? (params.category as AuditCategory)
    : "ALL";
  const actorId = typeof params.actor === "string" ? params.actor : "";
  const start = typeof params.start === "string" ? params.start : "";
  const end = typeof params.end === "string" ? params.end : "";
  const page = parsePageNumber(params.page);
  const data = await listAuditLogs({ category, actorId, start, end, page });
  const actorOptions = await listAllUsers();
  return (
    <AuditLogClient
      rows={data.rows}
      total={data.total}
      totalAll={data.totalAll}
      page={data.page}
      category={category}
      actorId={actorId}
      start={start}
      end={end}
      actorOptions={actorOptions}
    />
  );
}
