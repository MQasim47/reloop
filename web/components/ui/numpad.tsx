"use client";

import { Delete } from "lucide-react";
import { useEffect } from "react";
import { WEIGHT_LIMITS } from "@/lib/domain/rates";
import { useT } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";

/** Appends a key to a weight string: one decimal place, within limits. */
export function pressKey(current: string, key: string): string {
  if (key === "back") return current.slice(0, -1);
  if (key === "clear") return "";
  if (key === ".") {
    if (current.includes(".")) return current;
    return current === "" ? "0." : `${current}.`;
  }
  const [, dec] = current.split(".");
  if (dec !== undefined && dec.length >= 1) return current;
  const next = current === "0" ? key : `${current}${key}`;
  if (Number(next) > WEIGHT_LIMITS.maxKg) return current;
  return next;
}

/**
 * Large number pad for weighing on the street: 64 px keys, works with gloves,
 * and with a hardware keyboard.
 */
export function NumberPad({ value, onChange, className }: { value: string; onChange: (v: string) => void; className?: string }) {
  const { t } = useT();
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "back"];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (/^[0-9]$/.test(e.key)) onChange(pressKey(value, e.key));
      else if (e.key === "." || e.key === ",") onChange(pressKey(value, "."));
      else if (e.key === "Backspace") onChange(pressKey(value, "back"));
      else if (e.key === "Escape") return;
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [value, onChange]);

  return (
    <div className={cn("grid grid-cols-3 gap-2", className)} dir="ltr">
      {keys.map((k) => (
        <button
          key={k}
          type="button"
          onClick={() => onChange(pressKey(value, k))}
          aria-label={k === "back" ? t("collector.numpadBackspace") : k}
          data-key={k}
          className={cn(
            "num grid h-16 place-items-center rounded-lg text-[28px] font-medium transition-[background-color,transform] duration-100 select-none active:scale-[0.97]",
            k === "back" ? "bg-transparent text-muted hover:bg-fg/5" : "bg-surface text-fg hover:bg-line-strong/70",
          )}
        >
          {k === "back" ? <Delete className="size-7" /> : k}
        </button>
      ))}
    </div>
  );
}
