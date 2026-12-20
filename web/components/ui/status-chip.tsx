"use client";

import type { BatchStatus, PickupStatus, Verification } from "@/lib/domain/types";
import { useT } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";

const PICKUP_TONE: Record<PickupStatus, string> = {
  REQUESTED: "bg-info-soft text-info",
  ACCEPTED: "bg-copper-soft text-copper-fg",
  COLLECTED: "bg-warning-soft text-warning",
  CONFIRMED: "bg-fg/[0.08] text-fg",
  IN_BATCH: "bg-plum-soft text-plum",
  DELIVERED: "bg-success-soft text-success",
  REWARDED: "bg-spark text-on-spark",
  CANCELLED: "bg-fg/[0.05] text-muted line-through decoration-1",
  DISPUTED: "bg-danger-soft text-danger",
};

const BATCH_TONE: Record<BatchStatus, string> = {
  IN_TRANSIT: "bg-plum-soft text-plum",
  RECEIVED: "bg-success-soft text-success",
  FLAGGED: "bg-danger-soft text-danger",
  RESOLVED: "bg-fg/[0.08] text-fg",
};

const VERIFY_TONE: Record<Verification, string> = {
  pending: "bg-warning-soft text-warning",
  verified: "bg-success-soft text-success",
  rejected: "bg-danger-soft text-danger",
};

const base = "inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold whitespace-nowrap";

function Dot() {
  return <span className="size-1.5 rounded-full bg-current" aria-hidden />;
}

export function StatusChip({ status, className }: { status: PickupStatus; className?: string }) {
  const { t } = useT();
  return (
    <span className={cn(base, PICKUP_TONE[status], className)} data-status={status}>
      <Dot />
      {t(`status.${status}`)}
    </span>
  );
}

export function BatchChip({ status, className }: { status: BatchStatus; className?: string }) {
  const { t } = useT();
  return (
    <span className={cn(base, BATCH_TONE[status], className)} data-status={status}>
      <Dot />
      {t(`batchStatus.${status}`)}
    </span>
  );
}

export function VerificationChip({ status, className }: { status: Verification; className?: string }) {
  const { t } = useT();
  return (
    <span className={cn(base, VERIFY_TONE[status], className)}>
      <Dot />
      {t(`verification.${status}`)}
    </span>
  );
}

export function Badge({ className, tone = "neutral", children }: { className?: string; tone?: "neutral" | "copper" | "spark" | "danger" | "warning" | "info"; children: React.ReactNode }) {
  const tones = {
    neutral: "bg-fg/[0.07] text-fg",
    copper: "bg-copper-soft text-copper-fg",
    spark: "bg-spark text-on-spark",
    danger: "bg-danger-soft text-danger",
    warning: "bg-warning-soft text-warning",
    info: "bg-info-soft text-info",
  };
  return <span className={cn(base, tones[tone], className)}>{children}</span>;
}
