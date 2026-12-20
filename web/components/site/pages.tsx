"use client";

import Link from "next/link";
import { ArrowRight, Coins, HandHeart, MapPin, Ruler, Sprout } from "lucide-react";
import { Accordion } from "radix-ui";
import { PRODUCT } from "@/lib/config";
import { AREA_NAMES } from "@/lib/data/areas";
import type { TKey } from "@/lib/i18n/core";
import { useT } from "@/lib/i18n/provider";
import { Button } from "@/components/ui/button";
import { LoopTracker } from "@/components/ui/loop-tracker";
import { Section } from "./chrome";

function PageHero({ eyebrow, title, lead }: { eyebrow?: string; title: string; lead?: string }) {
  return (
    <section className="grain border-b border-line">
      <div className="mx-auto max-w-[1200px] px-5 py-16 sm:px-8 sm:py-24">
        {eyebrow && <div className="mb-4 text-xs font-semibold tracking-wider text-copper-fg uppercase">{eyebrow}</div>}
        <h1 className="max-w-4xl font-display text-[40px] leading-[1.05] font-medium tracking-tight sm:text-6xl">{title}</h1>
        {lead && <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">{lead}</p>}
      </div>
    </section>
  );
}

export function AboutView() {
  const { t, fmt, locale } = useT();
  const principles = [
    { icon: Ruler, k: "pr1" },
    { icon: HandHeart, k: "pr2" },
    { icon: Coins, k: "pr3" },
    { icon: Sprout, k: "pr4" },
  ] as const;
  return (
    <>
      <PageHero eyebrow={t("site.nav.about")} title={t("site.about.title")} lead={t("site.about.lead")} />
      <Section>
        <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr]">
          <h2 className="font-display text-3xl font-medium tracking-tight sm:text-4xl">{t("site.about.storyTitle")}</h2>
          <div className="flex flex-col gap-5 text-lg leading-relaxed text-fg/85">
            <p>{t("site.about.story1")}</p>
            <p>{t("site.about.story2")}</p>
            <p>{t("site.about.story3")}</p>
          </div>
        </div>
      </Section>
      <Section tone="mist" title={t("site.about.principlesTitle")}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {principles.map(({ icon: Icon, k }) => (
            <div key={k} className="rounded-xl bg-raised p-6 shadow-e1">
              <Icon className="size-6 text-copper" aria-hidden />
              <h3 className="mt-4 font-display text-xl">{t(`site.about.${k}Title`)}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">{t(`site.about.${k}Body`)}</p>
            </div>
          ))}
        </div>
      </Section>
      <Section tone="ink">
        <div className="grid items-center gap-12 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <h2 className="font-display text-3xl font-medium tracking-tight sm:text-5xl">{t("site.about.pilotTitle")}</h2>
            <p className="mt-5 text-lg leading-relaxed text-on-panel-muted">{t("site.about.pilotBody")}</p>
            <h3 className="mt-10 text-xs font-semibold tracking-wider text-on-panel-muted uppercase">{t("site.about.areasTitle")}</h3>
            <ul className="mt-4 flex flex-wrap gap-2">
              {AREA_NAMES.map((a) => (
                <li key={a} className="inline-flex items-center gap-1.5 rounded-full bg-on-panel/[0.07] px-3 py-1.5 text-sm">
                  <MapPin className="size-3.5 text-copper" aria-hidden />
                  {fmt.area(a)}
                </li>
              ))}
            </ul>
            <p className="mt-8 text-sm text-on-panel-muted">{t("site.footer.pilot", { city: PRODUCT.pilotCity[locale], province: PRODUCT.province[locale] })}</p>
          </div>
          <div className="mx-auto w-full max-w-[340px]">
            <LoopTracker pickup={{ status: "IN_BATCH", events: [] }} size="lg" />
          </div>
        </div>
      </Section>
      <CtaStrip />
    </>
  );
}

function CtaStrip() {
  const { t } = useT();
  return (
    <section className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-6 px-5 py-16 sm:flex-row sm:items-center sm:px-8">
      <div>
        <h2 className="font-display text-3xl font-medium tracking-tight">{t("site.cta.title")}</h2>
        <p className="mt-2 text-muted">{t("site.cta.body")}</p>
      </div>
      <Button asChild size="lg">
        <Link href="/sign-in">
          {t("site.cta.button")} <ArrowRight className="flip-rtl" />
        </Link>
      </Button>
    </section>
  );
}

const FAQ_GROUPS: { title: TKey; qs: number[] }[] = [
  { title: "site.faq.groupGeneral", qs: [1, 2] },
  { title: "site.faq.groupHouseholds", qs: [3, 4, 5] },
  { title: "site.faq.groupCollectors", qs: [6, 7] },
  { title: "site.faq.groupPartners", qs: [8, 9] },
];

export function FaqView() {
  const { t } = useT();
  return (
    <>
      <PageHero eyebrow={t("site.nav.faq")} title={t("site.faq.title")} lead={t("site.faq.lead", { email: PRODUCT.supportEmail })} />
      <Section>
        <div className="flex flex-col gap-14">
          {FAQ_GROUPS.map((g) => (
            <div key={g.title} className="grid gap-6 lg:grid-cols-[1fr_2.2fr]">
              <h2 className="font-display text-2xl font-medium">{t(g.title)}</h2>
              <Accordion.Root type="multiple" className="border-t border-line-strong">
                {g.qs.map((n) => (
                  <Accordion.Item key={n} value={`q${n}`} className="border-b border-line-strong">
                    <Accordion.Header>
                      <Accordion.Trigger className="group flex w-full items-center justify-between gap-6 py-5 text-start text-lg font-semibold transition-colors hover:text-copper-fg">
                        {t(`site.faq.q${n}` as TKey)}
                        <span className="relative grid size-8 shrink-0 place-items-center rounded-full border border-field/50" aria-hidden>
                          <span className="absolute h-0.5 w-3 bg-current" />
                          <span className="absolute h-3 w-0.5 bg-current transition-transform duration-200 group-data-[state=open]:scale-y-0" />
                        </span>
                      </Accordion.Trigger>
                    </Accordion.Header>
                    <Accordion.Content className="overflow-hidden data-[state=closed]:animate-[fade-out_120ms] data-[state=open]:animate-[fade-in_200ms]">
                      <p className="max-w-2xl pb-6 text-[16px] leading-relaxed text-muted">{t(`site.faq.a${n}` as TKey)}</p>
                    </Accordion.Content>
                  </Accordion.Item>
                ))}
              </Accordion.Root>
            </div>
          ))}
        </div>
      </Section>
      <CtaStrip />
    </>
  );
}

export function PrivacyView() {
  const { t } = useT();
  return (
    <>
      <PageHero title={t("site.privacy.title")} lead={t("site.privacy.lead")} />
      <Section>
        <div className="mx-auto max-w-3xl">
          <p className="mb-10 text-sm text-muted">{t("site.privacy.updated")}</p>
          {([1, 2, 3, 4, 5, 6] as const).map((n) => (
            <section key={n} className="mb-10">
              <h2 className="font-display text-2xl font-medium">{t(`site.privacy.s${n}Title`)}</h2>
              <p className="mt-3 text-[17px] leading-relaxed text-fg/85">{t(`site.privacy.s${n}Body`, { email: PRODUCT.supportEmail })}</p>
            </section>
          ))}
        </div>
      </Section>
    </>
  );
}
