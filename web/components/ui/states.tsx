"use client";

import { CircleAlert, RotateCcw, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { useT } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";
import { Button } from "./button";

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton rounded-md", className)} aria-hidden />;
}

/** Generic page skeleton shown while the client store rehydrates. */
export function PageSkeleton({ rows = 3 }: { rows?: number }) {
  const { t } = useT();
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-6">
      <span className="sr-only">{t("common.loading")}</span>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-9 w-72 max-w-full" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
      </div>
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-20" />
      ))}
    </div>
  );
}

/** Empty states draw a small open loop instead of a stock illustration. */
export function EmptyState({
  icon: Icon,
  title,
  body,
  action,
  className,
  compact,
}: {
  icon?: LucideIcon;
  title: ReactNode;
  body?: ReactNode;
  action?: ReactNode;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center text-center", compact ? "px-4 py-8" : "px-6 py-14", className)}>
      <div className="relative mb-4 grid size-16 place-items-center">
        <svg viewBox="0 0 64 64" className="absolute inset-0 size-16" aria-hidden>
          <circle cx="32" cy="32" r="28" fill="none" stroke="var(--line-strong)" strokeWidth="2" strokeDasharray="4 5" />
          <path d="M32 4 A28 28 0 0 1 60 32" fill="none" stroke="var(--copper)" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        {Icon && <Icon className="size-6 text-muted" aria-hidden />}
      </div>
      <h3 className="font-display text-lg font-medium text-fg">{title}</h3>
      {body && <p className="mt-1 max-w-sm text-sm text-muted">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ title, body, onRetry, className }: { title?: string; body?: string; onRetry?: () => void; className?: string }) {
  const { t } = useT();
  return (
    <div role="alert" className={cn("flex flex-col items-center justify-center px-6 py-14 text-center", className)}>
      <div className="mb-4 grid size-14 place-items-center rounded-full bg-danger-soft text-danger">
        <CircleAlert className="size-6" aria-hidden />
      </div>
      <h3 className="font-display text-lg font-medium">{title ?? t("states.errorTitle")}</h3>
      <p className="mt-1 max-w-sm text-sm text-muted">{body ?? t("states.errorBody")}</p>
      {onRetry && (
        <Button variant="outline" className="mt-5" onClick={onRetry}>
          <RotateCcw /> {t("common.retry")}
        </Button>
      )}
    </div>
  );
}

export function Notice({
  tone = "info",
  icon: Icon,
  title,
  children,
  action,
  className,
}: {
  tone?: "info" | "warning" | "danger" | "success" | "copper";
  icon?: LucideIcon;
  title?: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  const tones = {
    info: "bg-info-soft text-info",
    warning: "bg-warning-soft text-warning",
    danger: "bg-danger-soft text-danger",
    success: "bg-success-soft text-success",
    copper: "bg-copper-soft text-copper-fg",
  };
  return (
    <div className={cn("flex items-start gap-3 rounded-md p-4", tones[tone], className)}>
      {Icon && <Icon className="mt-0.5 size-5 shrink-0" aria-hidden />}
      <div className="min-w-0 flex-1 text-sm">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={cn("text-fg/80", title && "mt-0.5")}>{children}</div>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
