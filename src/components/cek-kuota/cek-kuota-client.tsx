"use client";

import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  CircleAlert,
  IdCard,
  Loader2,
  Save,
  ScanSearch,
  UserPlus,
} from "lucide-react";
import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { checkQuotaAction, saveTransactionAction } from "@/app/actions/quota.actions";
import { ProductQuotaCard } from "@/components/cek-kuota/product-quota-card";
import { PageHeading } from "@/components/shared/page-heading";
import { ToneBadge } from "@/components/shared/status-badges";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getInitials } from "@/components/layout/nav";
import { formatNik, isValidNik, limitNik } from "@/lib/nik";
import type { QuotaInfo } from "@/lib/quota";
import type { Citizen } from "@/lib/types";
import { citizenNameSchema } from "@/lib/validators";
import { formatWibDateLong } from "@/lib/wib";
import { cn } from "@/lib/utils";

interface SaveSuccess {
  code: string;
  citizenName: string;
  productCount: number;
  totalQuantity: number;
}

export function CekKuotaClient({
  activeProductCount,
}: {
  activeProductCount: number;
}) {
  const [nikDigits, setNikDigits] = useState("");
  const [nikError, setNikError] = useState<string | null>(null);
  const [checkedNik, setCheckedNik] = useState<string | null>(null);
  const [citizen, setCitizen] = useState<Citizen | null>(null);
  const [quotas, setQuotas] = useState<QuotaInfo[]>([]);
  const [citizenName, setCitizenName] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState<SaveSuccess | null>(null);

  const nikRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const successRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!success) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    successRef.current?.scrollIntoView({
      behavior: reduce ? "auto" : "smooth",
      block: "center",
    });
  }, [success]);

  const isNewCitizen = checkedNik !== null && citizen === null;

  const rowStates = useMemo(
    () =>
      quotas.map((quota) => {
        const raw = quantities[quota.product.id] ?? "";
        const value = raw === "" ? 0 : Number(raw);
        let error: string | null = null;
        if (raw !== "") {
          if (!Number.isInteger(value) || value < 0) {
            error = "Jumlah harus bilangan bulat minimal 1.";
          } else if (value > quota.remaining) {
            error =
              quota.remaining === 0
                ? `Kuota ${quota.product.name} sudah habis untuk periode ini.`
                : `Jumlah ${quota.product.name} melebihi sisa kuota (tersisa ${quota.remaining} ${quota.product.unit}).`;
          }
        }
        return { quota, raw, value, error };
      }),
    [quotas, quantities],
  );

  const selectedRows = rowStates.filter((row) => row.value > 0 && row.error === null);
  const invalidRows = rowStates.filter((row) => row.error !== null);
  const hasSelection = selectedRows.length > 0;
  const totalQuantity = selectedRows.reduce((sum, row) => sum + row.value, 0);

  const hasActiveProducts = activeProductCount > 0;
  const isBusy = saving || checking;

  function handleNikChange(rawValue: string) {
    setNikDigits(limitNik(rawValue));
    if (nikError) setNikError(null);
    if (success) setSuccess(null);
  }

  async function handleCheck(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);
    if (!isValidNik(nikDigits)) {
      setNikError("NIK harus tepat 16 digit angka.");
      setCheckedNik(null);
      setCitizen(null);
      setQuotas([]);
      setQuantities({});
      setCitizenName("");
      setNameError(null);
      setSuccess(null);
      nikRef.current?.focus();
      return;
    }
    setNikError(null);
    setQuantities({});
    setCitizenName("");
    setNameError(null);
    setSubmitError(null);
    setSuccess(null);
    setChecking(true);
    try {
      const result = await checkQuotaAction(nikDigits);
      if (!result.ok) {
        setNikError(result.error);
        setCheckedNik(null);
        setCitizen(null);
        setQuotas([]);
        return;
      }
      setCitizen(result.data.citizen);
      setQuotas(result.data.quotas);
      setCheckedNik(nikDigits);
    } catch {
      setNikError("Koneksi terputus saat memeriksa kuota. Coba lagi.");
      setCheckedNik(null);
      setCitizen(null);
      setQuotas([]);
    } finally {
      setChecking(false);
    }
  }

  function handleResetAll() {
    if (isBusy) return;
    setNikDigits("");
    setCheckedNik(null);
    setCitizen(null);
    setQuotas([]);
    setQuantities({});
    setCitizenName("");
    setNameError(null);
    setNikError(null);
    setSubmitError(null);
    setSuccess(null);
    window.requestAnimationFrame(() => nikRef.current?.focus());
  }

  function handleClearSelection() {
    if (isBusy) return;
    setQuantities({});
    setSubmitError(null);
    setSuccess(null);
  }

  function handleQuantityChange(productId: string, value: string) {
    if (isBusy) return;
    const digits = value
      .replace(/\D/g, "")
      .replace(/^0+(?=\d)/, "")
      .slice(0, 4);
    setQuantities((previous) => {
      const next = { ...previous };
      if (digits === "") delete next[productId];
      else next[productId] = digits;
      return next;
    });
    setSubmitError(null);
    if (success) setSuccess(null);
  }

  function handleStep(productId: string, direction: -1 | 1) {
    if (isBusy) return;
    const row = rowStates.find((item) => item.quota.product.id === productId);
    if (!row) return;
    const current = Number.isFinite(row.value) ? row.value : 0;
    const next =
      direction === 1
        ? Math.min(row.quota.remaining, current + 1)
        : Math.max(0, current - 1);
    handleQuantityChange(productId, String(next));
  }

  async function handleSave() {
    if (isBusy || !checkedNik) return;
    if (!hasActiveProducts) return;
    setSubmitError(null);
    setSuccess(null);

    if (invalidRows.length > 0) {
      setSubmitError("Perbaiki jumlah produk yang ditandai sebelum menyimpan transaksi.");
      return;
    }
    if (selectedRows.length === 0) {
      setSubmitError("Pilih minimal satu produk dengan jumlah lebih dari 0.");
      return;
    }

    if (isNewCitizen) {
      const parsedName = citizenNameSchema.safeParse(citizenName);
      if (!parsedName.success) {
        setNameError(parsedName.error.issues[0]?.message ?? "Nama lengkap warga tidak valid.");
        nameRef.current?.focus();
        return;
      }
    }

    setSaving(true);
    try {
      const result = await saveTransactionAction({
        nik: checkedNik,
        citizen_name: citizenName.trim(),
        items: selectedRows.map((row) => ({
          product_id: row.quota.product.id,
          quantity: row.value,
        })),
      });
      if (!result.ok) {
        setSubmitError(result.error);
        return;
      }
      const savedName = result.data.overview.citizen?.full_name ?? citizenName.trim();
      setCitizen(result.data.overview.citizen);
      setQuotas(result.data.overview.quotas);
      setSuccess({
        code: result.data.transaction.transaction_code,
        citizenName: savedName,
        productCount: selectedRows.length,
        totalQuantity,
      });
      setQuantities({});
      setCitizenName("");
      setNameError(null);
      setSubmitError(null);
      toast.success(`Transaksi ${result.data.transaction.transaction_code} berhasil disimpan.`);
    } catch {
      setSubmitError("Koneksi terputus saat menyimpan transaksi. Input tetap di layar; coba lagi.");
    } finally {
      setSaving(false);
    }
  }

  const subtotalLabel = `${selectedRows.length} produk · ${totalQuantity} item`;
  const saveDisabled = isBusy || !hasSelection || invalidRows.length > 0;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <PageHeading
        title="Cek kuota subsidi"
        description="Masukkan NIK warga untuk melihat sisa kuota periode berjalan, lalu catat jumlah produk yang diambil dalam satu transaksi."
      />

      <section
        aria-label="Pencarian NIK"
        className="rounded-xl border border-border bg-card p-4 shadow-xs sm:p-5"
      >
        <form onSubmit={handleCheck} noValidate className="flex flex-col gap-3 sm:flex-row sm:items-start">
          <div className="grid flex-1 gap-1.5">
            <Label htmlFor="nik-input">Nomor Induk Kependudukan (NIK)</Label>
            <div className="relative">
              <IdCard
                className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                ref={nikRef}
                id="nik-input"
                name="nik"
                autoFocus
                autoComplete="off"
                inputMode="numeric"
                placeholder="3314 0112 0585 0001"
                value={formatNik(nikDigits)}
                onChange={(event) => handleNikChange(event.target.value)}
                aria-invalid={Boolean(nikError)}
                aria-describedby={nikError ? "nik-error" : "nik-hint"}
                className="h-12 pl-11 text-base font-semibold tracking-wide tabular-nums sm:h-11"
              />
            </div>
            {nikError ? (
              <p id="nik-error" role="alert" className="text-xs font-medium text-danger">
                {nikError}
              </p>
            ) : (
              <p id="nik-hint" className="text-xs text-muted-foreground">
                Ketik atau tempel 16 digit NIK. Huruf, spasi, dan tanda hubung akan diabaikan.
              </p>
            )}
          </div>
          <Button
            type="submit"
            size="lg"
            className="h-12 shrink-0 sm:mt-5 sm:h-11"
            disabled={isBusy}
          >
            {checking ? <Loader2 className="animate-spin" aria-hidden="true" /> : <ScanSearch aria-hidden="true" />}
            {checking ? "Memeriksa…" : "Cek Kuota"}
          </Button>
        </form>
      </section>

      {checkedNik ? (
        <section
          aria-label="Identitas warga"
          className="rounded-xl border border-border bg-card p-4 shadow-xs sm:p-5"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3.5">
              <Avatar className="size-12">
                <AvatarFallback
                  className={cn(
                    "text-base font-bold",
                    citizen ? "bg-primary/10 text-primary" : "bg-warning-bg text-warning",
                  )}
                >
                  {citizen ? (
                    getInitials(citizen.full_name)
                  ) : (
                    <UserPlus className="size-5" aria-hidden="true" />
                  )}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-lg font-semibold tracking-tight">
                    {citizen ? citizen.full_name : "Warga Baru"}
                  </h2>
                  {citizen ? (
                    <ToneBadge tone="success" icon={BadgeCheck}>
                      Warga Terdaftar
                    </ToneBadge>
                  ) : (
                    <ToneBadge tone="warning" icon={UserPlus}>
                      Belum Terdaftar
                    </ToneBadge>
                  )}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  NIK{" "}
                  <span className="font-semibold tracking-wide text-foreground tabular-nums">
                    {formatNik(checkedNik)}
                  </span>
                  {citizen ? ` · Terdaftar sejak ${formatWibDateLong(citizen.created_at)}` : null}
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-10 shrink-0 self-start sm:self-auto"
              onClick={handleResetAll}
              disabled={isBusy}
            >
              <ArrowLeft aria-hidden="true" />
              Cek NIK Berikutnya
            </Button>
          </div>

          {isNewCitizen ? (
            <div className="mt-4 grid gap-1.5 border-t border-border pt-4">
              <Label htmlFor="new-citizen-name">
                Nama Lengkap Warga <span className="text-danger">*</span>
              </Label>
              <Input
                ref={nameRef}
                id="new-citizen-name"
                autoComplete="off"
                placeholder="Contoh: Siti Aminah"
                value={citizenName}
                onChange={(event) => {
                  setCitizenName(event.target.value);
                  if (nameError) setNameError(null);
                  if (success) setSuccess(null);
                }}
                aria-invalid={Boolean(nameError)}
                aria-describedby={nameError ? "new-citizen-name-error" : "new-citizen-name-hint"}
                className="h-12 sm:h-10 sm:max-w-md"
              />
              {nameError ? (
                <p
                  id="new-citizen-name-error"
                  role="alert"
                  className="text-xs font-medium text-danger"
                >
                  {nameError}
                </p>
              ) : (
                <p id="new-citizen-name-hint" className="text-xs leading-relaxed text-muted-foreground">
                  NIK ini belum tercatat. Data warga baru disimpan bersamaan dengan transaksi
                  pertama yang berhasil (nama 2–100 karakter).
                </p>
              )}
            </div>
          ) : null}
        </section>
      ) : null}

      {success ? (
        <div
          ref={successRef}
          role="status"
          className="flex items-start gap-3 rounded-xl bg-success-bg px-4 py-3.5 text-success ring-1 ring-success/20 ring-inset"
        >
          <CheckCircle2 className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <div className="min-w-0 text-sm">
            <p className="font-semibold">Transaksi berhasil dicatat</p>
            <p className="mt-0.5 leading-relaxed">
              <span className="font-semibold tabular-nums">{success.code}</span> untuk{" "}
              {success.citizenName} — {success.productCount} produk, {success.totalQuantity} item.
              Sisa kuota di bawah sudah diperbarui.
            </p>
          </div>
        </div>
      ) : null}

      {!hasActiveProducts ? (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-xl bg-warning-bg px-4 py-4 text-warning ring-1 ring-warning/20 ring-inset sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3 text-sm">
            <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
            <p className="font-semibold leading-relaxed">
              Belum ada produk bersubsidi aktif. Hubungi Admin untuk mengaktifkan produk.
            </p>
          </div>
        </div>
      ) : checkedNik ? (
        <>
          <section aria-label="Daftar produk bersubsidi" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">Produk bersubsidi</h2>
              <p className="text-xs text-muted-foreground">
                Sisa kuota dihitung otomatis dari transaksi aktif periode berjalan (WIB).
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {rowStates.map((row) => (
                <ProductQuotaCard
                  key={row.quota.product.id}
                  quota={row.quota}
                  rawQuantity={row.raw}
                  error={row.error}
                  onQuantityChange={handleQuantityChange}
                  onStep={handleStep}
                />
              ))}
            </div>
          </section>

          <section
            aria-label="Ringkasan transaksi"
            className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-20 rounded-xl border border-border bg-card shadow-lg shadow-foreground/5 lg:bottom-4"
          >
            {submitError ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 border-b border-danger/20 bg-danger-bg px-4 py-3 text-sm font-medium text-danger"
              >
                <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{submitError}</span>
              </div>
            ) : null}
            <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-muted-foreground">
                  Ringkasan untuk{" "}
                  <span className="font-semibold text-foreground">
                    {citizen ? citizen.full_name : citizenName.trim() || "Warga Baru"}
                  </span>
                </p>
                {hasSelection ? (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex h-7 items-center rounded-lg bg-primary/10 px-2.5 text-xs font-semibold text-primary tabular-nums">
                      {subtotalLabel}
                    </span>
                    {selectedRows.map((row) => (
                      <span
                        key={row.quota.product.id}
                        className="inline-flex h-7 items-center rounded-lg bg-muted px-2.5 text-xs font-medium tabular-nums"
                      >
                        {row.quota.product.name} ×{row.value} {row.quota.product.unit}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Belum ada produk dipilih. Tentukan jumlah pada kartu produk di atas.
                  </p>
                )}
                {invalidRows.length > 0 ? (
                  <p className="mt-1.5 text-xs font-medium text-danger">
                    Ada {invalidRows.length} jumlah produk yang perlu diperbaiki.
                  </p>
                ) : null}
              </div>
              <div className="grid grid-cols-[1fr_1.6fr] gap-2 sm:flex sm:shrink-0 sm:items-center">
                <Button
                  type="button"
                  variant="outline"
                  className="h-11"
                  onClick={handleClearSelection}
                  disabled={isBusy || (!hasSelection && Object.keys(quantities).length === 0)}
                >
                  Batal
                </Button>
                <Button
                  type="button"
                  className="h-11"
                  onClick={() => void handleSave()}
                  disabled={saveDisabled}
                  aria-busy={saving}
                >
                  {saving ? (
                    <Loader2 className="animate-spin" aria-hidden="true" />
                  ) : (
                    <Save aria-hidden="true" />
                  )}
                  {saving ? "Menyimpan…" : "Simpan Pengambilan"}
                </Button>
              </div>
            </div>
          </section>
        </>
      ) : (
        <div className="rounded-xl border border-dashed border-border bg-card/70 px-6 py-10 text-center">
          <div className="mx-auto grid size-12 place-items-center rounded-xl bg-primary/10 text-primary">
            <ScanSearch className="size-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-base font-semibold">Mulai dengan NIK warga</h2>
          <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-muted-foreground">
            Setelah NIK dicek, sisa kuota tiap produk bersubsidi beserta aturan periodenya akan
            tampil di sini. Anda dapat mencatat beberapa produk sekaligus sebelum menyimpan.
          </p>
          <ol className="mx-auto mt-5 flex max-w-lg flex-col items-center justify-center gap-2 text-xs text-muted-foreground sm:flex-row sm:gap-3">
            <li className="inline-flex items-center gap-1.5">
              <span className="grid size-5 place-items-center rounded-full bg-muted text-[10px] font-semibold text-foreground">
                1
              </span>
              Masukkan NIK 16 digit
            </li>
            <li className="inline-flex items-center gap-1.5">
              <span className="grid size-5 place-items-center rounded-full bg-muted text-[10px] font-semibold text-foreground">
                2
              </span>
              Pilih jumlah produk
            </li>
            <li className="inline-flex items-center gap-1.5">
              <span className="grid size-5 place-items-center rounded-full bg-muted text-[10px] font-semibold text-foreground">
                3
              </span>
              Simpan transaksi
            </li>
          </ol>
        </div>
      )}
    </div>
  );
}
