import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { exportFileName, toExportRows, type ExportRow } from "./columns";
import { buildCsv } from "./csv";
import { buildXlsx } from "./xlsx";
import type { ReportRow } from "@/lib/reports";

const reportRows: ReportRow[] = [
  {
    created_at: "2026-12-22T07:05:00.000Z",
    transaction_code: "TRX-20261222-001",
    nik: "3314011205850001",
    citizen_name: "Siti Aminah",
    product_name: "Minyakita",
    quantity: 3,
    unit: "liter",
    cashier_name: "Rudi Hartono",
    status: "ACTIVE",
    void_reason: "",
  },
  {
    created_at: "2026-12-22T08:00:00.000Z",
    transaction_code: "TRX-20261222-002",
    nik: "3314012804850013",
    citizen_name: "=HYPERLINK(\"http://jahat\")",
    product_name: "Gula Pasir",
    quantity: 1,
    unit: "kg",
    cashier_name: "Rudi Hartono",
    status: "VOIDED",
    void_reason: "Salah input, \"koreksi\"",
  },
];

describe("ekspor laporan", () => {
  it("membuat nama file sesuai format PRD", () => {
    expect(exportFileName("2026-12-21", "2026-12-22", "csv")).toBe(
      "laporan-subsidi-kdmp-20261221-20261222.csv",
    );
    expect(exportFileName("2026-12-21", "2026-12-22", "xlsx")).toBe(
      "laporan-subsidi-kdmp-20261221-20261222.xlsx",
    );
  });

  it("CSV memakai BOM UTF-8, kolom sesuai PRD, dan NIK aman sebagai teks", () => {
    const csv = buildCsv(toExportRows(reportRows));
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    const lines = csv.slice(1).trimEnd().split("\r\n");
    expect(lines[0]).toBe(
      "Waktu Transaksi (WIB),Kode Transaksi,NIK,Nama Warga,Nama Produk,Jumlah,Satuan,Petugas,Status,Alasan Void",
    );
    expect(lines[1]).toContain('"=""3314011205850001"""');
    expect(lines[1]).toContain(",3,liter,");
    expect(lines[1]).toContain("ACTIVE");
    expect(lines[2]).toContain("VOIDED");
    expect(lines[2]).not.toContain('"=HYPERLINK');
    expect(lines[2]).toContain("'=HYPERLINK");
    expect(lines[2]).toContain('"Salah input, ""koreksi"""');
    expect(lines[2]).toContain('"=""3314012804850013"""');
  });

  it("XLSX menyimpan NIK sebagai teks dengan numFmt @ dan data utuh", async () => {
    const buffer = await buildXlsx(toExportRows(reportRows));
    const workbook = new ExcelJS.Workbook();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await workbook.xlsx.load(buffer as any);
    const sheet = workbook.worksheets[0]!;
    expect(sheet.getRow(1).getCell(1).value).toBe("Waktu Transaksi (WIB)");
    expect(sheet.getRow(2).getCell(3).value).toBe("3314011205850001");
    expect(typeof sheet.getRow(2).getCell(3).value).toBe("string");
    expect(sheet.getColumn(3).numFmt).toBe("@");
    expect(sheet.getRow(2).getCell(6).value).toBe(3);
    expect(sheet.getRow(3).getCell(3).value).toBe("3314012804850013");
    expect(sheet.getColumn(6).numFmt).toBe("0");
    expect(sheet.getRow(2).getCell(9).value).toBe("ACTIVE");
    expect(sheet.getRow(3).getCell(10).value).toBe('Salah input, "koreksi"');
  });

  it("menolak NIK tidak valid di CSV tanpa mengeksekusi formula", () => {
    const evil: ExportRow = {
      waktu: "22 Des 2026, 14.05 WIB",
      kode: "TRX-20261222-003",
      nik: "=1+1",
      nama: "+Nama",
      produk: "-Produk",
      jumlah: 1,
      satuan: "@satuan",
      petugas: "Admin",
      status: "ACTIVE",
      alasan_void: "",
    };
    const csv = buildCsv([evil]);
    const dataLine = csv.slice(1).trimEnd().split("\r\n")[1]!;
    expect(dataLine).not.toContain(",=1+1,");
    expect(dataLine).toContain("'=1+1");
    expect(dataLine).toContain("'+Nama");
    expect(dataLine).toContain("'-Produk");
    expect(dataLine).toContain("'@satuan");
  });
});
