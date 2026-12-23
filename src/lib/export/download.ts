import type { ReportFilters } from "@/lib/reports";
import { exportFileName } from "./columns";

export type ExportFormat = "csv" | "xlsx";

export async function downloadReport(
  format: ExportFormat,
  filters: ReportFilters,
): Promise<{ ok: true; count: number } | { ok: false; error: string }> {
  try {
    const response = await fetch("/api/laporan/export", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ format, ...filters }),
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as
        | { error?: string }
        | null;
      return {
        ok: false,
        error: payload?.error ?? "Gagal membuat file laporan. Coba lagi beberapa saat lagi.",
      };
    }

    const blob = await response.blob();
    const filename = exportFileName(filters.start, filters.end, format);
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    const count = Number(response.headers.get("X-Row-Count") ?? "0");
    return { ok: true, count };
  } catch {
    return {
      ok: false,
      error: "Koneksi terputus saat mengunduh laporan. Periksa jaringan lalu coba lagi.",
    };
  }
}
