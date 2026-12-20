export const LOCALES = ["en", "ur"] as const;
export type Locale = (typeof LOCALES)[number];
export const LOCALE_COOKIE = "reloop-locale";

export function isLocale(v: unknown): v is Locale {
  return v === "en" || v === "ur";
}

export function dirOf(locale: Locale): "ltr" | "rtl" {
  return locale === "ur" ? "rtl" : "ltr";
}

/** Widens literal string leaves to `string` so another language can satisfy the shape. */
export type DeepStringify<T> = { [K in keyof T]: T[K] extends string ? string : DeepStringify<T[K]> };

type Leaves<T, P extends string = ""> = {
  [K in keyof T & string]: T[K] extends string ? `${P}${K}` : Leaves<T[K], `${P}${K}.`>;
}[keyof T & string];

import type { en } from "./en";
export type Dict = DeepStringify<typeof en>;
export type TKey = Leaves<typeof en>;
export type TParams = Record<string, string | number>;

export function lookup(dict: Dict, key: string): string | undefined {
  let node: unknown = dict;
  for (const part of key.split(".")) {
    if (node && typeof node === "object" && part in node) node = (node as Record<string, unknown>)[part];
    else return undefined;
  }
  return typeof node === "string" ? node : undefined;
}

export function interpolate(template: string, params?: TParams): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in params ? String(params[k]) : m));
}

/** Intl locale tags. Urdu keeps Latin digits (see DECISIONS.md #19). */
export function intlLocale(locale: Locale): string {
  return locale === "ur" ? "ur-PK-u-nu-latn" : "en-PK";
}
