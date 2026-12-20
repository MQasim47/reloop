import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Raised paper card. `tone="ink"` gives the dark hero card used for key moments. */
export function Card({ className, tone = "paper", ...props }: ComponentProps<"div"> & { tone?: "paper" | "mist" | "ink" | "outline" }) {
  return (
    <div
      className={cn(
        "rounded-lg",
        tone === "paper" && "border border-line bg-raised shadow-e1",
        tone === "mist" && "bg-surface",
        tone === "ink" && "bg-panel text-on-panel",
        tone === "outline" && "border border-line-strong",
        className,
      )}
      {...props}
    />
  );
}

export function CardHeader({
  title,
  description,
  action,
  className,
  as: As = "h2",
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
  as?: "h2" | "h3";
}) {
  return (
    <div className={cn("flex items-start justify-between gap-4 p-5 pb-0 sm:p-6 sm:pb-0", className)}>
      <div className="min-w-0">
        <As className="text-base font-semibold text-fg">{title}</As>
        {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function CardBody({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("p-5 sm:p-6", className)} {...props} />;
}

/** Page title block used at the top of every app screen. */
export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  eyebrow?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="min-w-0">
        {eyebrow && <div className="mb-2 text-xs font-semibold tracking-wider text-copper-fg uppercase">{eyebrow}</div>}
        <h1 className="font-display text-[28px] leading-tight font-medium tracking-tight text-fg sm:text-[34px]">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-[15px] text-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function SectionTitle({ children, action, className }: { children: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("mb-3 flex items-center justify-between gap-3", className)}>
      <h2 className="text-[13px] font-semibold tracking-wider text-muted uppercase">{children}</h2>
      {action}
    </div>
  );
}
