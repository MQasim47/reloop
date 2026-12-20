"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  Check,
  EyeOff,
  Factory,
  House,
  MessageSquareWarning,
  Scale,
  ScanLine,
  Store,
  Trash2,
  Truck,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import { PRODUCT } from "@/lib/config";
import { LOOP_STAGES } from "@/lib/domain/status";
import type { TKey } from "@/lib/i18n/core";
import { useT } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { LoopCenter, LoopTracker } from "@/components/ui/loop-tracker";
import { Segmented } from "@/components/ui/controls";
import { Section } from "./chrome";
import { AdminMock, CollectorMock, HeroVisual, HouseholdMock, RecyclerMock } from "./mockups";
import { PartnerForm } from "./partner-form";

const EASE = [0.2, 0.8, 0.2, 1] as const;

function Reveal({ children, delay = 0, className }: { children: React.ReactNode; delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.5, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  );
}

function Hero() {
  const { t, locale } = useT();
  const reduce = useReducedMotion();
  // CSS animations (not JS) so the first screen paints before hydration.
  const d = (i: number) => ({ animationDelay: `${i * 70}ms` });
  return (
    <section className="grain relative overflow-hidden">
      <div className="mx-auto grid max-w-[1200px] items-center gap-6 px-5 pt-10 pb-8 sm:px-8 lg:grid-cols-[1.1fr_1fr] lg:gap-10 lg:pt-16 lg:pb-20">
        <div>
          <div style={d(0)} className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-line-strong bg-raised/70 py-1.5 ps-2 pe-3.5 text-[13px] font-semibold">
            <span className="relative grid size-2.5 place-items-center">
              <span className="absolute inset-0 animate-ping rounded-full bg-success/50 [animation-iteration-count:3]" />
              <span className="size-2 rounded-full bg-success" />
            </span>
            {t("site.hero.eyebrow", { city: PRODUCT.pilotCity[locale], province: PRODUCT.province[locale] })}
          </div>
          <h1 className="mt-6 font-display text-[44px] leading-[1.02] font-medium tracking-[-0.025em] sm:text-[64px] lg:text-[76px]">
            <span style={d(1)} className="animate-fade-up ur-shrink block">
              {t("site.hero.titleA")}
            </span>
            <span style={d(2)} className="animate-fade-up ur-shrink block text-copper-fg italic [font-variation-settings:'SOFT'_100]">
              {t("site.hero.titleB")}
            </span>
            <span style={d(3)} className="animate-fade-up relative mt-1 block w-fit text-[0.62em] leading-tight tracking-tight text-fg/85">
              {t("site.hero.titleC")}
              <svg viewBox="0 0 300 12" preserveAspectRatio="none" className="absolute -bottom-2 start-0 h-3 w-full text-spark" aria-hidden>
                <motion.path
                  d="M2 8 C 80 2, 220 2, 298 7"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="5"
                  strokeLinecap="round"
                  initial={reduce ? false : { pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.9, ease: EASE, delay: 0.6 }}
                />
              </svg>
            </span>
          </h1>
          <p style={d(4)} className="animate-fade-up mt-8 max-w-xl text-lg leading-relaxed text-muted">
            {t("site.hero.body")}
          </p>
          <div style={d(5)} className="animate-fade-up mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link href="/sign-in">
                {t("site.hero.ctaPrimary")} <ArrowRight className="flip-rtl" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="#partner">{t("site.hero.ctaSecondary")}</Link>
            </Button>
          </div>
          <ul style={d(6)} className="animate-fade-up mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-muted">
            {(["trust1", "trust2", "trust3"] as const).map((k) => (
              <li key={k} className="flex items-center gap-2">
                <Check className="size-4 text-success" strokeWidth={3} aria-hidden />
                {t(`site.hero.${k}`)}
              </li>
            ))}
          </ul>
        </div>
        <div style={d(3)} className="animate-fade-up origin-top max-sm:-mb-24 max-sm:scale-[0.82]">
          <HeroVisual />
        </div>
      </div>
    </section>
  );
}

function Problem() {
  const { t } = useT();
  const items: { icon: LucideIcon; k: "p1" | "p2" | "p3" | "p4" }[] = [
    { icon: Scale, k: "p1" },
    { icon: EyeOff, k: "p2" },
    { icon: Factory, k: "p3" },
    { icon: Trash2, k: "p4" },
  ];
  return (
    <Section eyebrow={t("site.problem.eyebrow")} title={t("site.problem.title")} body={t("site.problem.body")} tone="mist">
      <div className="grid gap-px overflow-hidden rounded-xl bg-line-strong sm:grid-cols-2 lg:grid-cols-4">
        {items.map(({ icon: Icon, k }, i) => (
          <Reveal key={k} delay={i * 0.06} className="flex flex-col gap-4 bg-surface p-7">
            <div className="flex items-center justify-between">
              <Icon className="size-6 text-copper" aria-hidden />
              <span className="num text-sm text-muted">0{i + 1}</span>
            </div>
            <h3 className="font-display text-xl font-medium">{t(`site.problem.${k}Title`)}</h3>
            <p className="text-[15px] leading-relaxed text-muted">{t(`site.problem.${k}Body`)}</p>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}

function HowItWorks() {
  const { t } = useT();
  const [active, setActive] = useState(5);
  const status = LOOP_STAGES[active];
  return (
    <Section id="how" eyebrow={t("site.how.eyebrow")} title={t("site.how.title")} body={t("site.how.body")} tone="ink">
      <div className="grid items-start gap-12 lg:grid-cols-[1fr_1.1fr]">
        <div className="top-28 mx-auto w-full max-w-[400px] lg:sticky">
          <LoopTracker pickup={{ status, events: [] }} size="lg" key={status}>
            <LoopCenter pickup={{ status, events: [] }} primary={t(`site.how.s${active + 1}Title` as TKey)} />
          </LoopTracker>
        </div>
        <ol className="flex flex-col gap-2">
          {LOOP_STAGES.map((s, i) => (
            <motion.li key={s} onViewportEnter={() => setActive(i)} viewport={{ margin: "-45% 0px -45% 0px" }}>
              <button
                type="button"
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onClick={() => setActive(i)}
                aria-current={active === i ? "step" : undefined}
                className={cn(
                  "flex w-full gap-5 rounded-lg p-5 text-start transition-colors duration-200",
                  active === i ? "bg-on-panel/[0.07]" : "hover:bg-on-panel/[0.04]",
                )}
              >
                <span
                  className={cn(
                    "num grid size-10 shrink-0 place-items-center rounded-full text-lg transition-colors",
                    active === i ? (i === 5 ? "bg-spark text-on-spark" : "bg-copper text-on-copper") : "bg-on-panel/10 text-on-panel-muted",
                  )}
                >
                  {i + 1}
                </span>
                <span>
                  <span className="block font-display text-xl">{t(`site.how.s${i + 1}Title` as TKey)}</span>
                  <span className="mt-1 block text-[15px] leading-relaxed text-on-panel-muted">{t(`site.how.s${i + 1}Body` as TKey)}</span>
                </span>
              </button>
            </motion.li>
          ))}
        </ol>
      </div>
    </Section>
  );
}

function Who() {
  const { t } = useT();
  const cards: { icon: LucideIcon; k: "households" | "collectors" | "recyclers" | "businesses"; accent: string }[] = [
    { icon: House, k: "households", accent: "var(--cat-plastic)" },
    { icon: Truck, k: "collectors", accent: "var(--copper)" },
    { icon: Factory, k: "recyclers", accent: "var(--cat-glass)" },
    { icon: Store, k: "businesses", accent: "var(--cat-ewaste)" },
  ];
  return (
    <Section id="who" eyebrow={t("site.who.eyebrow")} title={t("site.who.title")}>
      <div className="grid gap-4 md:grid-cols-2">
        {cards.map(({ icon: Icon, k, accent }, i) => (
          <Reveal key={k} delay={i * 0.06} className="group relative overflow-hidden rounded-xl border border-line bg-raised p-7 shadow-e1 sm:p-8">
            <span className="absolute -end-10 -top-10 size-40 rounded-full border-[14px] opacity-[0.09] transition-transform duration-500 group-hover:scale-110" style={{ borderColor: accent }} aria-hidden />
            <span className="grid size-12 place-items-center rounded-lg text-bone" style={{ backgroundColor: accent }}>
              <Icon className="size-6" aria-hidden />
            </span>
            <h3 className="mt-6 font-display text-2xl font-medium">{t(`site.who.${k}Title`)}</h3>
            <p className="mt-2 max-w-md text-[15px] leading-relaxed text-muted">{t(`site.who.${k}Body`)}</p>
            <ul className="mt-5 flex flex-col gap-2 text-sm font-medium">
              {(["P1", "P2", "P3"] as const).map((p) => (
                <li key={p} className="flex items-center gap-2.5">
                  <Check className="size-4 shrink-0 text-success" strokeWidth={3} aria-hidden />
                  {t(`site.who.${k}${p}`)}
                </li>
              ))}
            </ul>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}

type Tab = "household" | "collector" | "recycler" | "admin";

function Product() {
  const { t } = useT();
  const [tab, setTab] = useState<Tab>("household");
  const caps: Record<Tab, TKey> = {
    household: "site.product.capHousehold",
    collector: "site.product.capCollector",
    recycler: "site.product.capRecycler",
    admin: "site.product.capAdmin",
  };
  return (
    <Section id="product" eyebrow={t("site.product.eyebrow")} title={t("site.product.title")} body={t("site.product.body")} tone="mist">
      <Segmented
        label={t("site.product.title")}
        value={tab}
        onChange={setTab}
        options={[
          { value: "household", label: t("site.product.tabHousehold") },
          { value: "collector", label: t("site.product.tabCollector") },
          { value: "recycler", label: t("site.product.tabRecycler") },
          { value: "admin", label: t("site.product.tabAdmin") },
        ]}
      />
      <div className="mt-10 grid min-h-[620px] items-center gap-10 lg:grid-cols-[1fr_1.4fr]">
        <motion.div key={`c-${tab}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
          <p className="font-display text-3xl leading-snug">{t(caps[tab])}</p>
          <Button asChild variant="ink" className="mt-6">
            <Link href="/sign-in">
              {t("site.cta.button")} <ArrowRight className="flip-rtl" />
            </Link>
          </Button>
        </motion.div>
        <motion.div
          key={tab}
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.35, ease: EASE }}
          className="flex justify-center overflow-hidden py-2"
        >
          {tab === "household" && <HouseholdMock status="COLLECTED" />}
          {tab === "collector" && <CollectorMock />}
          {tab === "recycler" && <RecyclerMock />}
          {tab === "admin" && <AdminMock />}
        </motion.div>
      </div>
    </Section>
  );
}

function Trust() {
  const { t } = useT();
  const items: { icon: LucideIcon; k: "t1" | "t2" | "t3" }[] = [
    { icon: BadgeCheck, k: "t1" },
    { icon: MessageSquareWarning, k: "t2" },
    { icon: ScanLine, k: "t3" },
  ];
  return (
    <Section eyebrow={t("site.trust.eyebrow")} title={t("site.trust.title")}>
      <div className="grid gap-10 md:grid-cols-3">
        {items.map(({ icon: Icon, k }, i) => (
          <Reveal key={k} delay={i * 0.06}>
            <Icon className="size-7 text-copper" aria-hidden />
            <h3 className="mt-4 font-display text-2xl font-medium">{t(`site.trust.${k}Title`)}</h3>
            <p className="mt-2 text-[15px] leading-relaxed text-muted">{t(`site.trust.${k}Body`)}</p>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}

function Impact() {
  const { t } = useT();
  return (
    <Section id="impact" tone="ink" className="grain">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <div className="mb-4 flex items-center gap-2 text-xs font-semibold tracking-wider text-copper-fg uppercase">
            <span className="h-px w-6 bg-copper" aria-hidden />
            {t("site.impact.eyebrow")}
          </div>
          <h2 className="font-display text-[34px] leading-[1.08] font-medium tracking-tight sm:text-5xl">{t("site.impact.title")}</h2>
        </div>
        <p className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-warning/50 px-3 py-1.5 text-xs font-semibold text-warning sm:self-auto">
          <span className="size-1.5 rounded-full bg-warning" aria-hidden />
          {t("site.impact.note")}
        </p>
      </div>
      <dl className="mt-14 grid gap-px overflow-hidden rounded-xl bg-panel-line sm:grid-cols-2 lg:grid-cols-4">
        {([1, 2, 3, 4] as const).map((n, i) => (
          <Reveal key={n} delay={i * 0.06} className="bg-panel p-7">
            <dt className="sr-only">{t(`site.impact.i${n}Label`)}</dt>
            <dd>
              <span className="num block text-5xl font-medium tracking-tight text-spark sm:text-6xl" dir="ltr">
                {t(`site.impact.i${n}Value`)}
              </span>
              <span className="mt-3 block text-[15px] text-on-panel-muted">{t(`site.impact.i${n}Label`)}</span>
            </dd>
          </Reveal>
        ))}
      </dl>
    </Section>
  );
}

function Partner() {
  const { t } = useT();
  return (
    <Section id="partner" tone="mist">
      <div className="grid gap-12 lg:grid-cols-[1fr_1.3fr]">
        <div>
          <div className="mb-4 flex items-center gap-2 text-xs font-semibold tracking-wider text-copper-fg uppercase">
            <span className="h-px w-6 bg-copper" aria-hidden />
            {t("site.partner.eyebrow")}
          </div>
          <h2 className="font-display text-[34px] leading-[1.08] font-medium tracking-tight sm:text-5xl">{t("site.partner.title")}</h2>
          <p className="mt-5 text-lg text-muted">{t("site.partner.body")}</p>
          <div className="mt-8 flex gap-3 text-muted">
            {[Factory, Store, Truck, Building2].map((Icon, i) => (
              <span key={i} className="grid size-12 place-items-center rounded-full border border-line-strong">
                <Icon className="size-5" aria-hidden />
              </span>
            ))}
          </div>
        </div>
        <PartnerForm />
      </div>
    </Section>
  );
}

function CtaBand() {
  const { t } = useT();
  return (
    <section className="px-5 py-20 sm:px-8">
      <div className="grain relative mx-auto flex max-w-[1200px] flex-col items-start gap-6 overflow-hidden rounded-xl bg-copper p-8 text-on-copper sm:p-14 lg:flex-row lg:items-center lg:justify-between">
        <svg viewBox="0 0 200 200" className="absolute -end-16 -bottom-24 size-[360px] opacity-20" aria-hidden>
          <circle cx="100" cy="100" r="80" fill="none" stroke="currentColor" strokeWidth="22" strokeDasharray="400 100" strokeLinecap="round" />
        </svg>
        <div className="relative max-w-xl">
          <h2 className="font-display text-4xl leading-tight font-medium tracking-tight sm:text-5xl">{t("site.cta.title")}</h2>
          <p className="mt-3 text-lg text-on-copper/80">{t("site.cta.body")}</p>
        </div>
        <Button asChild size="lg" variant="ink" className="relative">
          <Link href="/sign-in">
            {t("site.cta.button")} <ArrowRight className="flip-rtl" />
          </Link>
        </Button>
      </div>
    </section>
  );
}

export function Landing() {
  return (
    <>
      <Hero />
      <Problem />
      <HowItWorks />
      <Who />
      <Product />
      <Trust />
      <Impact />
      <Partner />
      <CtaBand />
    </>
  );
}
