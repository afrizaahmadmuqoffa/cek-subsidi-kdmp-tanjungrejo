import type { LucideIcon } from "lucide-react";
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  ShieldCheck,
  User,
  XCircle,
} from "lucide-react";
import type { ReactNode } from "react";
import { QUOTA_STATUS_LABEL, ROLE_LABEL, TX_STATUS_LABEL } from "@/lib/labels";
import type { QuotaStatus } from "@/lib/quota";
import type { Role, TransactionStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

type Tone = "success" | "warning" | "danger" | "primary" | "neutral";

const toneClasses: Record<Tone, string> = {
  success: "bg-success-bg text-success ring-success/25",
  warning: "bg-warning-bg text-warning ring-warning/25",
  danger: "bg-danger-bg text-danger ring-danger/25",
  primary: "bg-primary/10 text-primary ring-primary/20",
  neutral: "bg-muted text-muted-foreground ring-border",
};

export function ToneBadge({
  tone,
  icon: Icon,
  children,
  className,
}: {
  tone: Tone;
  icon?: LucideIcon;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-xs font-semibold ring-1 ring-inset",
        toneClasses[tone],
        className,
      )}
    >
      {Icon ? <Icon className="size-3.5" aria-hidden="true" /> : null}
      {children}
    </span>
  );
}

const QUOTA_BADGE: Record<
  QuotaStatus,
  { tone: Tone; icon: LucideIcon }
> = {
  available: { tone: "success", icon: CheckCircle2 },
  limited: { tone: "warning", icon: AlertTriangle },
  empty: { tone: "danger", icon: XCircle },
};

export function QuotaBadge({
  status,
  className,
}: {
  status: QuotaStatus;
  className?: string;
}) {
  const config = QUOTA_BADGE[status];
  return (
    <ToneBadge tone={config.tone} icon={config.icon} className={className}>
      {QUOTA_STATUS_LABEL[status]}
    </ToneBadge>
  );
}

export function TransactionStatusBadge({
  status,
  className,
}: {
  status: TransactionStatus;
  className?: string;
}) {
  return (
    <ToneBadge
      tone={status === "ACTIVE" ? "success" : "danger"}
      icon={status === "ACTIVE" ? CheckCircle2 : Ban}
      className={className}
    >
      {TX_STATUS_LABEL[status]}
    </ToneBadge>
  );
}

export function RoleBadge({ role, className }: { role: Role; className?: string }) {
  return (
    <ToneBadge
      tone={role === "ADMIN" ? "primary" : "neutral"}
      icon={role === "ADMIN" ? ShieldCheck : User}
      className={className}
    >
      {ROLE_LABEL[role]}
    </ToneBadge>
  );
}

export function UserActiveBadge({
  active,
  className,
}: {
  active: boolean;
  className?: string;
}) {
  return (
    <ToneBadge
      tone={active ? "success" : "neutral"}
      icon={active ? CheckCircle2 : Ban}
      className={className}
    >
      {active ? "Aktif" : "Nonaktif"}
    </ToneBadge>
  );
}
