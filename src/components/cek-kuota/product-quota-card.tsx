"use client";

import {
  AlertTriangle,
  CalendarDays,
  CircleAlert,
  Minus,
  Package,
  Plus,
} from "lucide-react";
import { QuotaBadge } from "@/components/shared/status-badges";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { QuotaInfo } from "@/lib/quota";
import { cn } from "@/lib/utils";

const ICON_TONE: Record<QuotaInfo["status"], string> = {
  available: "bg-success-bg text-success",
  limited: "bg-warning-bg text-warning",
  empty: "bg-danger-bg text-danger",
};

const BAR_TONE: Record<QuotaInfo["status"], string> = {
  available: "bg-success",
  limited: "bg-warning",
  empty: "bg-danger",
};

const NUMBER_TONE: Record<QuotaInfo["status"], string> = {
  available: "text-foreground",
  limited: "text-warning",
  empty: "text-danger",
};

export function ProductQuotaCard({
  quota,
  rawQuantity,
  error,
  onQuantityChange,
  onStep,
}: {
  quota: QuotaInfo;
  rawQuantity: string;
  error: string | null;
  onQuantityChange: (productId: string, value: string) => void;
  onStep: (productId: string, direction: -1 | 1) => void;
}) {
  const { product, used, remaining, status, resetLabel, ruleLabel } = quota;
  const numeric = Number(rawQuantity || 0);
  const stepValue = Number.isFinite(numeric) ? numeric : 0;
  const isEmpty = status === "empty" || remaining <= 0;
  const selected = rawQuantity !== "" && stepValue > 0;
  const usedPercent = Math.min(100, Math.max(0, (used / product.max_quota) * 100));
  const titleId = `quota-title-${product.id}`;
  const errorId = `quota-error-${product.id}`;
  const hintId = `quota-hint-${product.id}`;

  return (
    <article
      aria-labelledby={titleId}
      className={cn(
        "flex flex-col rounded-xl border bg-card p-4 shadow-xs transition-[border-color,box-shadow,background-color] duration-200 sm:p-5",
        selected || error ? "border-primary/60 ring-2 ring-primary/15" : "border-border",
        isEmpty && "bg-muted/30",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className={cn(
              "grid size-10 shrink-0 place-items-center rounded-lg",
              ICON_TONE[status],
            )}
            aria-hidden="true"
          >
            <Package className="size-5" />
          </span>
          <div className="min-w-0">
            <h3 id={titleId} className="text-[15px] leading-snug font-semibold">
              {product.name}
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">Aturan: {ruleLabel}</p>
          </div>
        </div>
        <QuotaBadge status={status} />
      </div>

      <div className="mt-5 flex items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
            Sisa kuota
          </p>
          <p className="mt-1 flex items-baseline gap-1.5 tabular-nums">
            <span
              className={cn(
                "text-[2rem] leading-none font-bold tracking-tight",
                NUMBER_TONE[status],
              )}
            >
              {remaining}
            </span>
            <span className="text-sm font-medium text-muted-foreground">
              dari {product.max_quota} {product.unit}
            </span>
          </p>
        </div>
      </div>

      <div
        className="mt-4 h-2 w-full overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-label={`Pemakaian kuota ${product.name}`}
        aria-valuemin={0}
        aria-valuemax={product.max_quota}
        aria-valuenow={Math.min(used, product.max_quota)}
        aria-valuetext={`${used} dari ${product.max_quota} ${product.unit} terpakai`}
      >
        <div
          className={cn("h-full rounded-full transition-[width] duration-300", BAR_TONE[status])}
          style={{ width: `${usedPercent}%` }}
        />
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <span className="tabular-nums">
          Terpakai {used} dari {product.max_quota} {product.unit}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <CalendarDays className="size-3.5" aria-hidden="true" />
          Reset {resetLabel}
        </span>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-4">
        <div className="min-w-0">
          <p className="text-sm font-medium">Jumlah diambil</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {isEmpty ? "Kuota habis untuk periode ini" : `Maksimal ${remaining} ${product.unit}`}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-11 rounded-lg"
            aria-label={`Kurangi jumlah ${product.name}`}
            disabled={isEmpty || stepValue <= 0}
            onClick={() => onStep(product.id, -1)}
          >
            <Minus aria-hidden="true" />
          </Button>
          <Input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
            value={rawQuantity}
            disabled={isEmpty}
            placeholder="0"
            aria-label={`Jumlah ${product.name}`}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : !isEmpty ? hintId : undefined}
            onChange={(event) => onQuantityChange(product.id, event.target.value)}
            className="h-11 w-14 px-1 text-center text-base font-semibold tabular-nums"
          />
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-11 rounded-lg"
            aria-label={`Tambah jumlah ${product.name}`}
            disabled={isEmpty || stepValue >= remaining}
            onClick={() => onStep(product.id, 1)}
          >
            <Plus aria-hidden="true" />
          </Button>
        </div>
      </div>

      {error ? (
        <p
          id={errorId}
          role="alert"
          className="mt-3 flex items-start gap-1.5 rounded-lg bg-danger-bg px-2.5 py-2 text-xs leading-relaxed font-medium text-danger"
        >
          <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : !isEmpty ? (
        <p id={hintId} className="sr-only">
          Masukkan jumlah {product.unit} yang diambil, maksimal {remaining}.
        </p>
      ) : (
        <p className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-muted-foreground">
          <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          <span>Jumlah tidak dapat diisi karena kuota habis. Reset {resetLabel}.</span>
        </p>
      )}
    </article>
  );
}
