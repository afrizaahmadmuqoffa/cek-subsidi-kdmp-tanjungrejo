import { z } from "zod";
import { stripNik } from "./nik";
import { LIMITS } from "./rules";
import { DAY_MS, parseDateParam } from "./wib";

export const nikField = z
  .string()
  .transform((value) => stripNik(value))
  .refine((value) => /^\d{16}$/.test(value), "NIK harus tepat 16 digit angka.");

const fullNameField = z
  .string()
  .trim()
  .min(LIMITS.citizenName.min, `Nama lengkap minimal ${LIMITS.citizenName.min} karakter.`)
  .max(LIMITS.citizenName.max, `Nama lengkap maksimal ${LIMITS.citizenName.max} karakter.`);

export const citizenNameSchema = fullNameField;

export const loginSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Username wajib diisi.")
    .max(LIMITS.username.max, "Username maksimal 30 karakter."),
  password: z.string().min(1, "Password wajib diisi."),
});

export const transactionInputSchema = z
  .object({
    nik: nikField,
    citizen_name: z.string().trim().max(100, "Nama lengkap maksimal 100 karakter."),
    items: z
      .array(
        z.object({
          product_id: z.string().min(1),
          quantity: z.coerce
            .number()
            .int("Jumlah harus bilangan bulat.")
            .min(0, "Jumlah tidak boleh negatif.")
            .max(LIMITS.maxQuota.max, "Jumlah melebihi batas wajar."),
        }),
      )
      .min(1, "Pilih minimal satu produk."),
  })
  .superRefine((value, ctx) => {
    if (!value.items.some((item) => item.quantity > 0)) {
      ctx.addIssue({
        code: "custom",
        path: ["items"],
        message: "Pilih minimal satu produk dengan jumlah lebih dari 0.",
      });
    }
  });

export const productFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(LIMITS.productName.min, `Nama produk minimal ${LIMITS.productName.min} karakter.`)
    .max(LIMITS.productName.max, `Nama produk maksimal ${LIMITS.productName.max} karakter.`),
  unit: z
    .string()
    .trim()
    .min(LIMITS.unit.min, "Satuan wajib diisi.")
    .max(LIMITS.unit.max, `Satuan maksimal ${LIMITS.unit.max} karakter.`),
  max_quota: z.coerce
    .number()
    .int("Batas kuota harus bilangan bulat.")
    .min(LIMITS.maxQuota.min, `Batas kuota minimal ${LIMITS.maxQuota.min}.`)
    .max(LIMITS.maxQuota.max, `Batas kuota maksimal ${LIMITS.maxQuota.max}.`),
  period_type: z.enum(["DAILY", "WEEKLY", "MONTHLY"], { error: "Periode kuota tidak valid." }),
});

export const voidReasonSchema = z
  .string()
  .trim()
  .min(LIMITS.voidReason.min, `Alasan pembatalan minimal ${LIMITS.voidReason.min} karakter.`)
  .max(LIMITS.voidReason.max, `Alasan pembatalan maksimal ${LIMITS.voidReason.max} karakter.`);

export const voidSchema = z.object({
  transaction_id: z.string().min(1),
  reason: voidReasonSchema,
});

export const usernameField = z
  .string()
  .trim()
  .min(LIMITS.username.min, "Username minimal 3 karakter.")
  .max(LIMITS.username.max, "Username maksimal 30 karakter.")
  .regex(
    /^[a-z0-9._]+$/,
    "Username hanya boleh huruf kecil, angka, titik, dan garis bawah (tanpa spasi).",
  );

export const passwordField = z
  .string()
  .min(LIMITS.password.min, "Password minimal 8 karakter.")
  .max(72, "Password maksimal 72 karakter.");

export const userCreateSchema = z.object({
  full_name: fullNameField,
  username: usernameField,
  role: z.enum(["ADMIN", "PETUGAS"], { error: "Peran pengguna tidak valid." }),
  password: passwordField,
});

export const userEditSchema = z.object({
  full_name: fullNameField,
  role: z.enum(["ADMIN", "PETUGAS"], { error: "Peran pengguna tidak valid." }),
});

export const passwordResetSchema = z
  .object({
    password: passwordField,
    confirm_password: z.string().min(1, "Ulangi password baru."),
  })
  .refine((value) => value.password === value.confirm_password, {
    path: ["confirm_password"],
    message: "Konfirmasi password tidak sama.",
  });

export const passwordChangeSchema = z
  .object({
    current_password: z.string().min(1, "Password saat ini wajib diisi."),
    password: passwordField,
    confirm_password: z.string().min(1, "Ulangi password baru."),
  })
  .refine((value) => value.password === value.confirm_password, {
    path: ["confirm_password"],
    message: "Konfirmasi password tidak sama.",
  });

const dateParamField = (label: string) =>
  z
    .string()
    .min(1, `${label} wajib diisi.`)
    .regex(/^\d{4}-\d{2}-\d{2}$/, `${label} tidak valid.`);

export const reportFilterSchema = z
  .object({
    start: dateParamField("Tanggal mulai"),
    end: dateParamField("Tanggal selesai"),
    product_id: z.string().optional().default(""),
    cashier_id: z.string().optional().default(""),
    status: z.enum(["ALL", "ACTIVE", "VOIDED"]).optional().default("ALL"),
  })
  .superRefine((value, ctx) => {
    const start = parseDateParam(value.start);
    if (!start) {
      ctx.addIssue({ code: "custom", path: ["start"], message: "Tanggal mulai tidak valid." });
      return;
    }
    const end = parseDateParam(value.end);
    if (!end) {
      ctx.addIssue({ code: "custom", path: ["end"], message: "Tanggal selesai tidak valid." });
      return;
    }
    if (start.getTime() > end.getTime()) {
      ctx.addIssue({
        code: "custom",
        path: ["end"],
        message: "Tanggal selesai tidak boleh lebih awal dari tanggal mulai.",
      });
      return;
    }
    const days = Math.round((end.getTime() - start.getTime()) / DAY_MS) + 1;
    if (days > LIMITS.reportMaxDays) {
      ctx.addIssue({
        code: "custom",
        path: ["end"],
        message: `Rentang laporan maksimal ${LIMITS.reportMaxDays} hari per unduhan.`,
      });
    }
  });

export const reportRowSchema = z.object({
  created_at: z.string().min(1),
  transaction_code: z.string().min(1),
  nik: z.string().regex(/^\d{16}$/, "NIK tidak valid."),
  citizen_name: z.string().min(1),
  product_name: z.string().min(1),
  quantity: z.coerce.number().int().min(1),
  unit: z.string().min(1),
  cashier_name: z.string().min(1),
  status: z.enum(["ACTIVE", "VOIDED"]),
  void_reason: z.string(),
});

export const exportRequestSchema = reportFilterSchema.extend({
  format: z.enum(["csv", "xlsx"]),
});

export type ExportRequest = z.infer<typeof exportRequestSchema>;
