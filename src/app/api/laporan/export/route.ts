import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { exportFileName, toExportRows } from "@/lib/export/columns";
import { buildCsv } from "@/lib/export/csv";
import { buildXlsx } from "@/lib/export/xlsx";
import { getReportRows } from "@/lib/queries/reports";
import { exportRequestSchema } from "@/lib/validators";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { error: "Sesi tidak ditemukan. Silakan masuk kembali." },
        { status: 401 },
      );
    }
    if (user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Akses ditolak. Ekspor laporan khusus Admin." },
        { status: 403 },
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Permintaan ekspor tidak valid." }, { status: 400 });
    }
    const parsed = exportRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data ekspor tidak valid." },
        { status: 400 },
      );
    }

    const { format, ...filters } = parsed.data;
    const rows = await getReportRows(filters);
    if (rows.length === 0) {
      return NextResponse.json({ error: "Tidak ada data untuk diekspor." }, { status: 400 });
    }

    const exportRows = toExportRows(rows);
    const filename = exportFileName(filters.start, filters.end, format);
    const headers = {
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Row-Count": String(rows.length),
    };

    if (format === "csv") {
      return new NextResponse(buildCsv(exportRows), {
        headers: { ...headers, "Content-Type": "text/csv; charset=utf-8" },
      });
    }

    const buffer = await buildXlsx(exportRows);
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        ...headers,
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal membuat laporan. Periksa koneksi lalu coba lagi." },
      { status: 500 },
    );
  }
}
