"use client";

import Link from "next/link";
import { ArrowRight, Menu, X } from "lucide-react";
import { Dialog as D } from "radix-ui";
import { useState } from "react";
import { PRODUCT } from "@/lib/config";
import { useT } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { LanguageToggle, ThemeToggle } from "@/components/shell/preferences";

const LINKS = [
  { href: "/#how", key: "site.nav.how" },
  { href: "/#who", key: "site.nav.who" },
  { href: "/#product", key: "site.nav.product" },
  { href: "/about", key: "site.nav.about" },
  { href: "/faq", key: "site.nav.faq" },
] as const;

export function SiteHeader() {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-line/60 bg-bg/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-6 px-5 sm:px-8">
        <Link href="/" aria-label={t("brand.homeLink")} className="text-fg">
          <Logo />
        </Link>
        <nav className="hidden flex-1 items-center gap-1 lg:flex" aria-label={t("common.menu")}>
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="rounded-md px-3 py-2 text-sm font-medium text-muted transition-colors hover:text-fg">
              {t(l.key)}
            </Link>
          ))}
        </nav>
        <div className="flex flex-1 items-center justify-end gap-1 lg:flex-none">
          <div className="hidden items-center sm:flex">
            <LanguageToggle />
            <ThemeToggle />
          </div>
          <Link href="/sign-in" className="hidden px-3 text-sm font-semibold text-fg hover:text-copper-fg md:inline">
            {t("common.signIn")}
          </Link>
          <Button asChild size="sm" className="hidden sm:inline-flex">
            <Link href="/sign-in">
              {t("site.nav.tryDemo")} <ArrowRight className="flip-rtl" />
            </Link>
          </Button>
          <D.Root open={open} onOpenChange={setOpen}>
            <D.Trigger asChild>
              <button type="button" className="-me-2 grid size-10 place-items-center rounded-md hover:bg-fg/5 lg:hidden" aria-label={t("common.openMenu")}>
                <Menu className="size-5" />
              </button>
            </D.Trigger>
            <D.Portal>
              <D.Overlay className="fixed inset-0 z-50 bg-ink/50 data-[state=open]:animate-[fade-in_160ms_ease-out]" />
              <D.Content className="fixed inset-x-0 top-0 z-50 rounded-b-xl bg-bg p-5 shadow-e2 outline-none data-[state=open]:animate-[fade-in_180ms_ease-out]">
                <D.Title className="sr-only">{t("common.menu")}</D.Title>
                <D.Description className="sr-only">{PRODUCT.name}</D.Description>
                <div className="flex items-center justify-between">
                  <Logo />
                  <D.Close className="grid size-10 place-items-center rounded-md hover:bg-fg/5" aria-label={t("common.closeMenu")}>
                    <X className="size-5" />
                  </D.Close>
                </div>
                <nav className="mt-6 flex flex-col">
                  {LINKS.map((l) => (
                    <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="border-b border-line py-3.5 font-display text-2xl">
                      {t(l.key)}
                    </Link>
                  ))}
                </nav>
                <div className="mt-6 flex items-center gap-1">
                  <LanguageToggle />
                  <ThemeToggle />
                </div>
                <Button asChild size="lg" className="mt-4 w-full">
                  <Link href="/sign-in" onClick={() => setOpen(false)}>
                    {t("site.nav.tryDemo")} <ArrowRight className="flip-rtl" />
                  </Link>
                </Button>
              </D.Content>
            </D.Portal>
          </D.Root>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  const { t, locale } = useT();
  const col = "flex flex-col gap-2.5 text-sm";
  const link = "text-on-panel-muted transition-colors hover:text-on-panel";
  return (
    <footer className="bg-panel text-on-panel">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <div className="max-w-sm">
          <Logo />
          <p className="mt-4 font-display text-xl leading-snug">{PRODUCT.tagline[locale]}</p>
          <p className="mt-4 text-sm text-on-panel-muted">{t("site.footer.pilot", { city: PRODUCT.pilotCity[locale], province: PRODUCT.province[locale] })}</p>
        </div>
        <div className={col}>
          <h3 className="mb-1 text-xs font-semibold tracking-wider text-on-panel-muted uppercase">{t("site.footer.product")}</h3>
          <Link className={link} href="/#how">{t("site.nav.how")}</Link>
          <Link className={link} href="/#who">{t("site.nav.who")}</Link>
          <Link className={link} href="/sign-in">{t("site.footer.demo")}</Link>
        </div>
        <div className={col}>
          <h3 className="mb-1 text-xs font-semibold tracking-wider text-on-panel-muted uppercase">{t("site.footer.company")}</h3>
          <Link className={link} href="/about">{t("site.nav.about")}</Link>
          <Link className={link} href="/faq">{t("site.nav.faq")}</Link>
          <Link className={link} href="/privacy">{t("site.footer.privacy")}</Link>
        </div>
        <div className={col}>
          <h3 className="mb-1 text-xs font-semibold tracking-wider text-on-panel-muted uppercase">{t("site.footer.contact")}</h3>
          <a className={link} href={`mailto:${PRODUCT.supportEmail}`}>{PRODUCT.supportEmail}</a>
          <a className={cn(link, "num")} href={`tel:${PRODUCT.supportPhone.replace(/\s/g, "")}`} dir="ltr">
            {PRODUCT.supportPhone}
          </a>
          <Link className={link} href="/#partner">{t("site.hero.ctaSecondary")}</Link>
        </div>
      </div>
      <div className="border-t border-panel-line">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3 px-5 py-6 text-xs text-on-panel-muted sm:px-8">
          <span>{t("site.footer.rights", { year: 2026, name: PRODUCT.name })}</span>
          <span className="flex items-center gap-2">
            <span className="size-1.5 rounded-full bg-[var(--color-brand-spark)]" aria-hidden />
            {t("site.hero.eyebrow", { city: PRODUCT.pilotCity[locale], province: PRODUCT.province[locale] })}
          </span>
        </div>
      </div>
    </footer>
  );
}

/** Section wrapper with eyebrow + title. */
export function Section({
  id,
  eyebrow,
  title,
  body,
  children,
  className,
  tone = "bone",
  headerClassName,
}: {
  id?: string;
  eyebrow?: string;
  title?: string;
  body?: string;
  children?: React.ReactNode;
  className?: string;
  tone?: "bone" | "ink" | "mist";
  headerClassName?: string;
}) {
  return (
    <section
      id={id}
      className={cn(
        "scroll-mt-16 py-20 sm:py-28",
        tone === "ink" && "dark bg-panel text-on-panel [--bg:var(--panel)]",
        tone === "mist" && "bg-surface",
        className,
      )}
    >
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        {(eyebrow || title) && (
          <div className={cn("mb-12 max-w-3xl sm:mb-16", headerClassName)}>
            {eyebrow && (
              <div className="mb-4 flex items-center gap-2 text-xs font-semibold tracking-wider text-copper-fg uppercase">
                <span className="h-px w-6 bg-copper" aria-hidden />
                {eyebrow}
              </div>
            )}
            {title && <h2 className="font-display text-[34px] leading-[1.08] font-medium tracking-tight sm:text-5xl">{title}</h2>}
            {body && <p className="mt-5 max-w-2xl text-lg text-muted">{body}</p>}
          </div>
        )}
        {children}
      </div>
    </section>
  );
}
