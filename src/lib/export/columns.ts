import type { ReportRow } from "@/lib/reports";
import type { TransactionStatus } from "@/lib/types";
import { formatWibDateTime } from "@/lib/wib";

export const EXPORT_COLUMNS = [
  { key: "waktu", header: "Waktu Transaksi (WIB)", width: 24 },
  { key: "kode", header: "Kode Transaksi", width: 20 },
  { key: "nik", header: "NIK", width: 20 },
  { key: "nama", header: "Nama Warga", width: 26 },
  { key: "produk", header: "Nama Produk", width: 22 },
  { key: "jumlah", header: "Jumlah", width: 10 },
  { key: "satuan", header: "Satuan", width: 12 },
  { key: "petugas", header: "Petugas", width: 22 },
  { key: "status", header: "Status", width: 12 },
  { key: "alasan_void", header: "Alasan Void", width: 32 },
] as const;

export type ExportColumnKey = (typeof EXPORT_COLUMNS)[number]["key"];
export type ExportRow = Record<ExportColumnKey, string | number>;

export function toExportRows(rows: ReportRow[]): ExportRow[] {
  return rows.map((row) => ({
    waktu: formatWibDateTime(row.created_at),
    kode: row.transaction_code,
    nik: row.nik,
    nama: row.citizen_name,
    produk: row.product_name,
    jumlah: row.quantity,
    satuan: row.unit,
    petugas: row.cashier_name,
    status: row.status satisfies TransactionStatus,
    alasan_void: row.void_reason,
  }));
}

export function exportFileName(start: string, end: string, format: "csv" | "xlsx"): string {
  return `laporan-subsidi-kdmp-${start.replaceAll("-", "")}-${end.replaceAll("-", "")}.${format}`;
}
