import { PRODUCT } from "@/lib/config";
import { cn } from "@/lib/utils";

/** The mark: a loop with a gap, the same ring used to track pickups. */
export function LogoMark({ className, closed = false }: { className?: string; closed?: boolean }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-7", className)} aria-hidden>
      <circle cx="16" cy="16" r="11" fill="none" stroke="currentColor" strokeOpacity="0.18" strokeWidth="4" />
      <path
        d={closed ? "M16 5 A11 11 0 1 1 15.99 5" : "M16 5 A11 11 0 1 1 6.47 21.5"}
        fill="none"
        stroke={closed ? "var(--color-brand-spark)" : "var(--color-brand-copper)"}
        strokeWidth="4"
        strokeLinecap="round"
      />
      <circle cx={closed ? 16 : 6.47} cy={closed ? 5 : 21.5} r="2.6" fill="currentColor" />
    </svg>
  );
}

export function Logo({ className, markClassName, compact }: { className?: string; markClassName?: string; compact?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-current", className)} dir="ltr">
      <LogoMark className={markClassName} />
      {!compact && (
        <span className="font-display text-[22px] leading-none font-semibold tracking-tight">
          {PRODUCT.logoText.lead}
          <span className="text-[var(--color-brand-copper)]">{PRODUCT.logoText.tail}</span>
        </span>
      )}
    </span>
  );
}
