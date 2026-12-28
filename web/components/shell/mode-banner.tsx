"use client";

import { Info } from "lucide-react";
import { useT } from "@/lib/i18n/provider";

/** Shown when live mode was asked for but Supabase is not configured, so demo data is in use. */
export function ModeBanner() {
  const { t } = useT();
  return (
    <div role="status" data-testid="mode-fallback-banner" className="flex items-center justify-center gap-2 bg-warning-soft px-4 py-1.5 text-center text-xs font-medium text-warning">
      <Info className="size-3.5 shrink-0" aria-hidden />
      {t("live.fallbackBanner")}
    </div>
  );
}
