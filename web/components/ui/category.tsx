"use client";

import { Check, Cog, Milk, Newspaper, Smartphone, Wine, type LucideIcon } from "lucide-react";
import type { ComponentProps } from "react";
import type { CategoryId } from "@/lib/domain/types";
import { useT } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";

export const CATEGORY_ICON: Record<CategoryId, LucideIcon> = {
  plastic: Milk,
  paper: Newspaper,
  metal: Cog,
  glass: Wine,
  ewaste: Smartphone,
};

/** CSS variable for each material colour (flips with the theme). */
export const CATEGORY_VAR: Record<CategoryId, string> = {
  plastic: "var(--cat-plastic)",
  paper: "var(--cat-paper)",
  metal: "var(--cat-metal)",
  glass: "var(--cat-glass)",
  ewaste: "var(--cat-ewaste)",
};

export function CategoryIcon({ category, className, size = "md" }: { category: CategoryId; className?: string; size?: "sm" | "md" | "lg" }) {
  const Icon = CATEGORY_ICON[category];
  const box = { sm: "size-7 rounded-sm [&_svg]:size-3.5", md: "size-10 rounded-md [&_svg]:size-5", lg: "size-14 rounded-lg [&_svg]:size-7" }[size];
  return (
    <span
      className={cn("inline-grid shrink-0 place-items-center", box, className)}
      style={{ color: CATEGORY_VAR[category], backgroundColor: `color-mix(in oklab, ${CATEGORY_VAR[category]} 14%, transparent)` }}
      aria-hidden
    >
      <Icon strokeWidth={1.9} />
    </span>
  );
}

export function CategoryDot({ category, className }: { category: CategoryId; className?: string }) {
  return <span className={cn("inline-block size-2.5 shrink-0 rounded-full", className)} style={{ backgroundColor: CATEGORY_VAR[category] }} aria-hidden />;
}

export function CategoryLabel({ category, className, showIcon = true }: { category: CategoryId; className?: string; showIcon?: boolean }) {
  const { fmt } = useT();
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      {showIcon && <CategoryIcon category={category} size="sm" />}
      <span>{fmt.category(category)}</span>
    </span>
  );
}

/** Large selectable tile used in the booking wizard. */
export function CategoryTile({
  category,
  selected,
  className,
  ...props
}: ComponentProps<"button"> & { category: CategoryId; selected: boolean }) {
  const { t } = useT();
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        "group relative flex min-h-[132px] flex-col items-start gap-3 rounded-lg border p-4 text-start transition-[border-color,background-color,box-shadow,transform] duration-200 ease-[var(--ease-loop)] active:scale-[0.99]",
        selected ? "border-fg bg-raised shadow-e1" : "border-line-strong bg-raised/60 hover:border-field",
        className,
      )}
      {...props}
    >
      <CategoryIcon category={category} />
      <span className="flex flex-col gap-0.5">
        <span className="font-semibold text-fg">{t(`categories.${category}.name`)}</span>
        <span className="text-[13px] leading-snug text-muted">{t(`categories.${category}.hint`)}</span>
      </span>
      <span
        className={cn(
          "absolute end-3 top-3 grid size-6 place-items-center rounded-full border transition-all duration-200",
          selected ? "border-fg bg-fg text-bg" : "border-field/60 text-transparent",
        )}
        aria-hidden
      >
        <Check className="size-3.5" strokeWidth={3} />
      </span>
    </button>
  );
}
