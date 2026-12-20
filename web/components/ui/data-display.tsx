"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowDownRight, ArrowUpRight, type LucideIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { useT } from "@/lib/i18n/provider";
import { cn, initials } from "@/lib/utils";

/** A big weight figure: Fraunces numerals, unit set small. */
export function WeightDisplay({
  kg,
  size = "md",
  className,
  label,
  tone = "default",
}: {
  kg: number;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
  label?: ReactNode;
  tone?: "default" | "panel" | "success";
}) {
  const { t, fmt } = useT();
  const sizes = { sm: "text-2xl", md: "text-4xl", lg: "text-5xl", xl: "text-6xl sm:text-7xl" };
  return (
    <div className={cn("flex flex-col", className)}>
      {label && <span className={cn("mb-1 text-xs font-semibold tracking-wider uppercase", tone === "panel" ? "text-on-panel-muted" : "text-muted")}>{label}</span>}
      <span className={cn("num flex items-baseline gap-1.5 leading-none font-medium tracking-tight", sizes[size], tone === "success" && "text-success")} dir="ltr">
        <span>{fmt.number(kg, 1)}</span>
        <span className={cn("font-sans text-[0.38em] font-semibold tracking-normal", tone === "panel" ? "text-on-panel-muted" : "text-muted")}>{t("common.kg")}</span>
      </span>
    </div>
  );
}

export function StatTile({
  label,
  value,
  unit,
  icon: Icon,
  delta,
  deltaLabel,
  hint,
  tone = "paper",
  className,
  badge,
}: {
  label: ReactNode;
  value: ReactNode;
  unit?: ReactNode;
  icon?: LucideIcon;
  /** Relative change, e.g. 0.12 for +12 %. */
  delta?: number;
  deltaLabel?: string;
  hint?: ReactNode;
  tone?: "paper" | "ink" | "spark";
  className?: string;
  badge?: ReactNode;
}) {
  const { fmt } = useT();
  const up = (delta ?? 0) >= 0;
  return (
    <div
      className={cn(
        "relative flex flex-col justify-between gap-4 overflow-hidden rounded-lg p-5",
        tone === "paper" && "border border-line bg-raised shadow-e1",
        tone === "ink" && "bg-panel text-on-panel",
        tone === "spark" && "bg-spark text-on-spark",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span className={cn("text-[13px] font-semibold", tone === "paper" ? "text-muted" : tone === "ink" ? "text-on-panel-muted" : "text-on-spark/75")}>{label}</span>
        {badge}
        {Icon && !badge && <Icon className={cn("size-[18px] shrink-0", tone === "paper" ? "text-copper" : "opacity-70")} aria-hidden />}
      </div>
      <div>
        <div className="flex items-baseline gap-1.5" dir="ltr">
          <span className="num text-[34px] leading-none font-medium tracking-tight">{value}</span>
          {unit && <span className={cn("text-sm font-semibold", tone === "paper" ? "text-muted" : "opacity-70")}>{unit}</span>}
        </div>
        {(delta !== undefined || hint) && (
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
            {delta !== undefined && (
              <span className={cn("inline-flex items-center gap-0.5 font-semibold", up ? "text-success" : "text-danger")}>
                {up ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
                {fmt.percent(delta, 0, true)}
              </span>
            )}
            {deltaLabel && <span className={tone === "paper" ? "text-muted" : "opacity-70"}>{deltaLabel}</span>}
            {hint && <span className={tone === "paper" ? "text-muted" : "opacity-75"}>{hint}</span>}
          </div>
        )}
      </div>
    </div>
  );
}

/** Animated count-up for headline numbers (instant with reduced motion). */
export function CountUp({ value, format }: { value: number; format?: (n: number) => string }) {
  const reduce = useReducedMotion();
  return (
    <motion.span
      key={value}
      initial={reduce ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}
    >
      {format ? format(value) : value}
    </motion.span>
  );
}

export function Avatar({ name, className, tone = "mist" }: { name: string; className?: string; tone?: "mist" | "copper" | "panel" }) {
  return (
    <span
      className={cn(
        "inline-grid size-10 shrink-0 place-items-center rounded-full text-sm font-semibold",
        tone === "mist" && "bg-surface text-fg",
        tone === "copper" && "bg-copper text-on-copper",
        tone === "panel" && "bg-on-panel/10 text-on-panel",
        className,
      )}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}

/* ── Tables ── */

export function Table({ className, ...props }: ComponentProps<"table">) {
  return (
    <div className="-mx-5 overflow-x-auto sm:mx-0">
      <table className={cn("w-full min-w-[640px] border-collapse text-sm", className)} {...props} />
    </div>
  );
}
export function THead(props: ComponentProps<"thead">) {
  return <thead {...props} />;
}
export function TR({ className, ...props }: ComponentProps<"tr">) {
  return <tr className={cn("border-b border-line last:border-0 transition-colors [tbody_&]:hover:bg-fg/[0.025]", className)} {...props} />;
}
export function TH({ className, ...props }: ComponentProps<"th">) {
  return <th className={cn("h-10 px-3 text-start text-xs font-semibold tracking-wide whitespace-nowrap text-muted uppercase first:ps-5 last:pe-5", className)} {...props} />;
}
export function TD({ className, ...props }: ComponentProps<"td">) {
  return <td className={cn("h-14 px-3 align-middle first:ps-5 last:pe-5", className)} {...props} />;
}

/** Definition list row used in detail panels. */
export function KeyValue({ label, children, className }: { label: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-start justify-between gap-4 py-2.5 text-sm", className)}>
      <dt className="text-muted">{label}</dt>
      <dd className="text-end font-medium text-fg">{children}</dd>
    </div>
  );
}
