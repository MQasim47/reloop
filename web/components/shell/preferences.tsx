"use client";

import { Languages, Monitor, Moon, Sun } from "lucide-react";
import { useT } from "@/lib/i18n/provider";
import { useTheme, type ThemePref } from "@/lib/theme";
import { cn } from "@/lib/utils";

/** Switches English ⇄ Urdu; label shows the language you'll switch to. */
export function LanguageToggle({ className, tone = "default" }: { className?: string; tone?: "default" | "panel" }) {
  const { locale, setLocale, t } = useT();
  const next = locale === "en" ? "ur" : "en";
  return (
    <button
      type="button"
      onClick={() => setLocale(next)}
      aria-label={t("shell.switchLanguage")}
      lang={next}
      className={cn(
        "inline-flex h-10 items-center gap-2 rounded-md px-3 text-sm font-semibold transition-colors",
        tone === "panel" ? "text-on-panel hover:bg-on-panel/10" : "text-fg hover:bg-fg/[0.06]",
        className,
      )}
    >
      <Languages className="size-[18px]" aria-hidden />
      <span className={next === "ur" ? "font-urdu text-[15px] leading-none" : ""}>{next === "ur" ? "اردو" : "English"}</span>
    </button>
  );
}

const ORDER: ThemePref[] = ["light", "dark", "system"];

export function ThemeToggle({ className, tone = "default" }: { className?: string; tone?: "default" | "panel" }) {
  const { pref, setPref } = useTheme();
  const { t } = useT();
  const Icon = pref === "light" ? Sun : pref === "dark" ? Moon : Monitor;
  const next = ORDER[(ORDER.indexOf(pref) + 1) % ORDER.length];
  return (
    <button
      type="button"
      onClick={() => setPref(next)}
      aria-label={`${t("shell.switchTheme")}: ${t(`common.${pref}`)}`}
      title={t(`common.${pref}`)}
      className={cn(
        "grid size-10 place-items-center rounded-md transition-colors",
        tone === "panel" ? "text-on-panel hover:bg-on-panel/10" : "text-fg hover:bg-fg/[0.06]",
        className,
      )}
    >
      <Icon className="size-[18px]" aria-hidden />
    </button>
  );
}

/** Three-way theme picker for profile screens. */
export function ThemePicker() {
  const { pref, setPref } = useTheme();
  const { t } = useT();
  const opts: { v: ThemePref; icon: typeof Sun }[] = [
    { v: "light", icon: Sun },
    { v: "dark", icon: Moon },
    { v: "system", icon: Monitor },
  ];
  return (
    <div role="radiogroup" aria-label={t("common.theme")} className="grid grid-cols-3 gap-2">
      {opts.map(({ v, icon: Icon }) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={pref === v}
          onClick={() => setPref(v)}
          className={cn(
            "flex h-12 items-center justify-center gap-2 rounded-md border text-sm font-semibold transition-colors",
            pref === v ? "border-fg bg-fg text-bg" : "border-field/50 hover:border-fg",
          )}
        >
          <Icon className="size-4" aria-hidden />
          {t(`common.${v}`)}
        </button>
      ))}
    </div>
  );
}

export function LanguagePicker() {
  const { locale, setLocale, t } = useT();
  return (
    <div role="radiogroup" aria-label={t("common.language")} className="grid grid-cols-2 gap-2">
      {(["en", "ur"] as const).map((l) => (
        <button
          key={l}
          type="button"
          role="radio"
          aria-checked={locale === l}
          lang={l}
          onClick={() => setLocale(l)}
          className={cn(
            "flex h-12 items-center justify-center rounded-md border text-sm font-semibold transition-colors",
            locale === l ? "border-fg bg-fg text-bg" : "border-field/50 hover:border-fg",
            l === "ur" && "font-urdu text-base",
          )}
        >
          {l === "en" ? "English" : "اردو"}
        </button>
      ))}
    </div>
  );
}
