"use client";

import { Switch as S, Tabs as T } from "radix-ui";
import { motion } from "framer-motion";
import { useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Switch({ className, size = "md", ...props }: ComponentProps<typeof S.Root> & { size?: "md" | "lg" }) {
  return (
    <S.Root
      className={cn(
        "peer relative inline-flex shrink-0 cursor-pointer items-center rounded-full border border-transparent bg-line-strong transition-colors duration-200 data-[state=checked]:bg-spark disabled:cursor-not-allowed disabled:opacity-50",
        size === "md" ? "h-6 w-11" : "h-9 w-16",
        className,
      )}
      {...props}
    >
      <S.Thumb
        className={cn(
          "block rounded-full bg-raised shadow-[0_1px_3px_rgb(21_20_43/0.3)] transition-transform duration-200 ease-[var(--ease-loop)] data-[state=checked]:bg-ink",
          size === "md"
            ? "size-5 translate-x-0.5 data-[state=checked]:translate-x-[21px] rtl:-translate-x-0.5 rtl:data-[state=checked]:-translate-x-[21px]"
            : "size-7 translate-x-1 data-[state=checked]:translate-x-[30px] rtl:-translate-x-1 rtl:data-[state=checked]:-translate-x-[30px]",
        )}
      />
    </S.Root>
  );
}

export const Tabs = T.Root;
export const TabsContent = T.Content;

export function TabsList({ className, ...props }: ComponentProps<typeof T.List>) {
  return (
    <T.List
      className={cn("scrollbar-none -mx-1 flex gap-1 overflow-x-auto border-b border-line px-1", className)}
      {...props}
    />
  );
}

export function TabsTrigger({ className, ...props }: ComponentProps<typeof T.Trigger>) {
  return (
    <T.Trigger
      className={cn(
        "relative -mb-px inline-flex h-11 shrink-0 items-center gap-2 border-b-2 border-transparent px-3 text-sm font-semibold text-muted transition-colors hover:text-fg data-[state=active]:border-copper data-[state=active]:text-fg",
        className,
      )}
      {...props}
    />
  );
}

/** Pill segmented control with a sliding indicator. */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
  size = "md",
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: ReactNode; count?: number }[];
  className?: string;
  size?: "sm" | "md";
  label: string;
}) {
  const id = useId();
  return (
    <div role="radiogroup" aria-label={label} className={cn("scrollbar-none inline-flex w-fit max-w-full gap-1 overflow-x-auto rounded-full bg-surface p-1", className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn(
              "relative shrink-0 rounded-full font-semibold transition-colors",
              size === "sm" ? "h-8 px-3 text-[13px]" : "h-9 px-4 text-sm",
              active ? "text-bg" : "text-muted hover:text-fg",
            )}
          >
            {active && (
              <motion.span
                layoutId={`seg-${id}`}
                className="absolute inset-0 rounded-full bg-fg"
                transition={{ type: "spring", bounce: 0.15, duration: 0.35 }}
              />
            )}
            <span className="relative flex items-center gap-1.5">
              {o.label}
              {o.count !== undefined && (
                <span className={cn("num rounded-full px-1.5 text-[11px] leading-4", active ? "bg-bg/20" : "bg-line-strong/70")}>{o.count}</span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Selectable chip (filters, time slots, days). */
export function ChoiceChip({
  selected,
  className,
  children,
  ...props
}: ComponentProps<"button"> & { selected: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-md border px-3.5 text-sm font-semibold transition-[background-color,border-color,color] duration-150",
        selected ? "border-fg bg-fg text-bg" : "border-field/50 bg-raised text-fg hover:border-fg/70",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
