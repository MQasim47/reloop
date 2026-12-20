"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useT } from "@/lib/i18n/provider";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export function NotFoundView() {
  const { t } = useT();
  return (
    <main className="grain flex min-h-dvh flex-col px-5 py-6 sm:px-10">
      <Link href="/" aria-label={t("brand.homeLink")} className="w-fit">
        <Logo />
      </Link>
      <div className="mx-auto flex max-w-xl flex-1 flex-col items-center justify-center py-16 text-center">
        <svg viewBox="0 0 200 200" className="w-56 max-w-full" aria-hidden>
          <circle cx="100" cy="100" r="78" fill="none" stroke="var(--track)" strokeWidth="6" strokeDasharray="2 9" strokeLinecap="round" />
          <path d="M100 22 A78 78 0 0 1 172 128" fill="none" stroke="var(--copper)" strokeWidth="10" strokeLinecap="round" />
          <circle cx="172" cy="128" r="9" fill="var(--copper)" />
          <text x="100" y="116" textAnchor="middle" fontFamily="var(--font-fraunces)" fontSize="46" fill="var(--fg)">404</text>
        </svg>
        <h1 className="mt-8 font-display text-4xl font-medium tracking-tight">{t("states.notFoundTitle")}</h1>
        <p className="mt-3 text-muted">{t("states.notFoundBody")}</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button asChild size="lg">
            <Link href="/">{t("states.notFoundHome")}</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/sign-in">
              {t("states.notFoundDemo")} <ArrowRight className="flip-rtl" />
            </Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
