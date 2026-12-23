"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

export function useQueryNavigation() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [pendingSource, setPendingSource] = useState<string | null>(null);

  function navigate(href: string, source: string) {
    startTransition(() => {
      setPendingSource(source);
      router.replace(href);
    });
  }

  return {
    isPending,
    pendingSource: isPending ? pendingSource : null,
    navigate,
  };
}
