"use client";

import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
  itemLabel = "data",
  pending = null,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  itemLabel?: string;
  pending?: "prev" | "next" | "all" | null;
}) {
  if (total === 0) return null;

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(Math.max(1, page), totalPages);
  const from = (current - 1) * pageSize + 1;
  const to = Math.min(total, current * pageSize);
  const isBusy = pending !== null;
  const pendingPrev = pending === "prev";
  const pendingNext = pending === "next";

  return (
    <div className="flex flex-col gap-3 border-t border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
      <p className="text-xs text-muted-foreground tabular-nums">
        Menampilkan{" "}
        <span className="font-semibold text-foreground">
          {from}–{to}
        </span>{" "}
        dari <span className="font-semibold text-foreground">{total}</span> {itemLabel}
      </p>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-11 flex-1 sm:h-9 sm:flex-none"
          onClick={() => onPageChange(current - 1)}
          disabled={current <= 1 || isBusy}
          aria-busy={pendingPrev}
        >
          {pendingPrev ? (
            <Loader2 className="animate-spin" aria-hidden="true" />
          ) : (
            <ChevronLeft aria-hidden="true" />
          )}
          Sebelumnya
        </Button>
        <span className="px-1 text-xs text-muted-foreground tabular-nums">
          Hal. {current}/{totalPages}
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-11 flex-1 sm:h-9 sm:flex-none"
          onClick={() => onPageChange(current + 1)}
          disabled={current >= totalPages || isBusy}
          aria-busy={pendingNext}
        >
          Berikutnya
          {pendingNext ? (
            <Loader2 className="animate-spin" aria-hidden="true" />
          ) : (
            <ChevronRight aria-hidden="true" />
          )}
        </Button>
      </div>
    </div>
  );
}
