"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { PRODUCT } from "@/lib/config";
import type { CategoryId } from "@/lib/domain/types";
import { areaLabel } from "@/lib/data/areas";
import { dirOf, interpolate, intlLocale, LOCALE_COOKIE, lookup, type Dict, type Locale, type TKey, type TParams } from "./core";
import { en } from "./en";
import { ur } from "./ur";

const DICTS: Record<Locale, Dict> = { en, ur };

export interface Formatters {
  number: (n: number, digits?: number) => string;
  kg: (n: number) => string;
  pkr: (n: number) => string;
  points: (n: number) => string;
  percent: (ratio: number, digits?: number, signed?: boolean) => string;
  date: (iso: string | number | Date, style?: "short" | "medium" | "long" | "day" | "time" | "dayTime" | "month") => string;
  relative: (iso: string) => string;
  category: (c: CategoryId) => string;
  area: (a: string) => string;
}

interface I18nValue {
  locale: Locale;
  dir: "ltr" | "rtl";
  t: (key: TKey, params?: TParams) => string;
  setLocale: (l: Locale) => void;
  fmt: Formatters;
  /** Picks the right field of a bilingual record such as a coupon title. */
  pick: (v: { en: string; ur: string }) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ initialLocale, children }: { initialLocale: Locale; children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    document.cookie = `${LOCALE_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = l;
    document.documentElement.dir = dirOf(l);
  }, []);

  const value = useMemo<I18nValue>(() => {
    const dict = DICTS[locale];
    const t = (key: TKey, params?: TParams) => interpolate(lookup(dict, key) ?? lookup(en, key) ?? key, { name: PRODUCT.name, ...params });
    return { locale, dir: dirOf(locale), t, setLocale, fmt: makeFormatters(locale, t), pick: (v) => v[locale] || v.en };
  }, [locale, setLocale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useT(): I18nValue {
  const v = useContext(I18nContext);
  if (!v) throw new Error("useT must be used inside <I18nProvider>");
  return v;
}

function makeFormatters(locale: Locale, t: I18nValue["t"]): Formatters {
  const tag = intlLocale(locale);
  const nf = (digits: number) => new Intl.NumberFormat(tag, { maximumFractionDigits: digits, minimumFractionDigits: 0 });
  const nf0 = nf(0);
  const nf1 = new Intl.NumberFormat(tag, { maximumFractionDigits: 1, minimumFractionDigits: 1 });
  const dateFormats = {
    short: { day: "numeric", month: "short" },
    medium: { day: "numeric", month: "short", year: "numeric" },
    long: { weekday: "long", day: "numeric", month: "long" },
    day: { weekday: "short", day: "numeric", month: "short" },
    time: { hour: "numeric", minute: "2-digit" },
    dayTime: { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" },
    month: { month: "short", year: "2-digit" },
  } satisfies Record<string, Intl.DateTimeFormatOptions>;
  return {
    number: (n, digits = 0) => nf(digits).format(n),
    kg: (n) => `${Number.isInteger(n) ? nf0.format(n) : nf1.format(n)} ${t("common.kg")}`,
    pkr: (n) => (locale === "ur" ? `${nf0.format(Math.round(n))} روپے` : `Rs ${nf0.format(Math.round(n))}`),
    points: (n) => `${nf0.format(n)} ${t("common.pts")}`,
    percent: (ratio, digits = 0, signed = false) => {
      const s = new Intl.NumberFormat(tag, { style: "percent", maximumFractionDigits: digits, minimumFractionDigits: digits, signDisplay: signed ? "exceptZero" : "auto" }).format(ratio);
      return s;
    },
    date: (v, style = "medium") => new Intl.DateTimeFormat(tag, dateFormats[style]).format(new Date(v)),
    relative: (iso) => {
      const diff = Date.now() - Date.parse(iso);
      const min = Math.round(diff / 60_000);
      if (min < 1) return t("common.justNow");
      if (min < 60) return t("common.minutesAgo", { n: min });
      const h = Math.round(min / 60);
      if (h < 24) return t("common.hoursAgo", { n: h });
      const d = Math.round(h / 24);
      if (d < 7) return t("common.daysAgo", { n: d });
      return new Intl.DateTimeFormat(tag, dateFormats.short).format(new Date(iso));
    },
    category: (c) => t(`categories.${c}.name` as TKey),
    area: (a) => areaLabel(a, locale),
  };
}
