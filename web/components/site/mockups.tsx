"use client";

import { Bell, Check, CircleAlert, PackageCheck, QrCode, ScanLine, Sparkles, TrendingUp } from "lucide-react";
import type { ReactNode } from "react";
import type { CategoryId, PickupStatus } from "@/lib/domain/types";
import { useT } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";
import { Logo, LogoMark } from "@/components/brand/logo";
import { CATEGORY_VAR, CategoryIcon } from "@/components/ui/category";
import { LoopCenter, LoopTracker } from "@/components/ui/loop-tracker";
import { StatusChip } from "@/components/ui/status-chip";

const fakePickup = (status: PickupStatus) => ({ status, events: [] });

/** A phone drawn in CSS. Content is real UI at phone scale. */
export function PhoneFrame({ children, className, dark }: { children: ReactNode; className?: string; dark?: boolean }) {
  return (
    <div className={cn("relative w-[290px] shrink-0 rounded-[44px] bg-ink p-[10px] shadow-[0_40px_80px_-20px_rgb(21_20_43/0.45)] ring-1 ring-black/40", className)}>
      <div className={cn("relative h-[590px] overflow-hidden rounded-[34px]", dark ? "dark bg-bg text-fg" : "bg-bg text-fg")}>
        <div className="absolute top-2.5 left-1/2 z-10 h-[22px] w-[86px] -translate-x-1/2 rounded-full bg-ink" aria-hidden />
        <div className="flex h-full flex-col pt-10">{children}</div>
      </div>
    </div>
  );
}

function MiniBar({ title }: { title?: string }) {
  return (
    <div className="flex items-center justify-between px-4 pb-2">
      <LogoMark className="size-5 text-fg" />
      {title && <span className="text-[11px] font-semibold text-muted">{title}</span>}
      <Bell className="size-4 text-muted" aria-hidden />
    </div>
  );
}

/** Household: pickup detail with a closed loop and points ready. */
export function HouseholdMock({ status = "DELIVERED" }: { status?: PickupStatus }) {
  const { t, fmt } = useT();
  return (
    <PhoneFrame>
      <MiniBar title={t("site.hero.mockPickup")} />
      <div className="flex flex-1 flex-col gap-3 overflow-hidden px-4">
        <div className="flex items-center justify-between">
          <span className="font-display text-base">{t("site.hero.mockPickup")}</span>
          <StatusChip status={status} />
        </div>
        <div className="mx-auto w-[230px]">
          <LoopTracker pickup={fakePickup(status)} size="md">
            <LoopCenter pickup={fakePickup(status)} primary={<span dir="ltr">{fmt.kg(13.7)}</span>} secondary={fmt.pkr(728)} />
          </LoopTracker>
        </div>
        <div className="rounded-md border border-line bg-raised p-3">
          {(
            [
              ["plastic", 6.3, 441],
              ["paper", 7.4, 296],
            ] as [CategoryId, number, number][]
          ).map(([c, kg, pkr]) => (
            <div key={c} className="flex items-center gap-2.5 py-1.5 text-[13px]">
              <CategoryIcon category={c} size="sm" />
              <span className="flex-1 font-medium">{fmt.category(c)}</span>
              <span className="num whitespace-nowrap text-muted" dir="ltr">{fmt.kg(kg)}</span>
              <span className="num w-16 text-end font-semibold whitespace-nowrap" dir="ltr">{fmt.pkr(pkr)}</span>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-2 rounded-md bg-spark p-3 text-on-spark">
          <Sparkles className="size-4" aria-hidden />
          <span className="flex-1 text-[13px] font-semibold">{t("pickup.collectPoints", { points: 137 })}</span>
        </div>
      </div>
    </PhoneFrame>
  );
}

/** Collector: weighing with the big number pad. */
export function CollectorMock() {
  const { t, fmt } = useT();
  return (
    <PhoneFrame dark>
      <MiniBar title={t("collector.weighTitle")} />
      <div className="flex flex-1 flex-col gap-3 px-4">
        <div className="flex items-center gap-3 rounded-md bg-raised p-3">
          <CategoryIcon category="plastic" />
          <div className="flex-1">
            <div className="text-sm font-semibold">{fmt.category("plastic")}</div>
            <div className="text-[11px] text-muted">{t("common.rate")} · {fmt.pkr(70)}/{t("common.kg")}</div>
          </div>
        </div>
        <div className="py-2 text-center">
          <div className="num text-6xl font-medium tracking-tight" dir="ltr">
            6.3<span className="ms-1 font-sans text-xl text-muted">{t("common.kg")}</span>
          </div>
          <div className="mt-1 text-xs text-muted">{fmt.pkr(441)}</div>
        </div>
        <div className="grid grid-cols-3 gap-1.5" dir="ltr" aria-hidden>
          {["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "⌫"].map((k) => (
            <span key={k} className={cn("num grid h-12 place-items-center rounded-md text-xl", k === "⌫" ? "text-muted" : "bg-surface")}>
              {k}
            </span>
          ))}
        </div>
        <span className="mt-auto mb-4 grid h-12 place-items-center rounded-md bg-copper text-sm font-semibold text-on-copper">{t("collector.numpadSet", { kg: "6.3" })}</span>
      </div>
    </PhoneFrame>
  );
}

/** Recycler: receive a batch and see the weight check. */
export function RecyclerMock() {
  const { t, fmt } = useT();
  return (
    <div className="w-full max-w-[520px] overflow-hidden rounded-xl border border-line bg-raised shadow-e2">
      <div className="flex items-center gap-2 border-b border-line px-5 py-3">
        <ScanLine className="size-4 text-copper" aria-hidden />
        <span className="text-sm font-semibold">{t("recycler.receiveTitle")}</span>
      </div>
      <div className="grid gap-5 p-5 sm:grid-cols-[auto_1fr]">
        <div className="grid size-28 place-items-center rounded-lg bg-surface">
          <QrCode className="size-16 text-fg" aria-hidden />
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-xs font-semibold tracking-wider text-muted uppercase">{t("recycler.codeLabel")}</span>
          <span className="num text-3xl tracking-[0.2em]" dir="ltr">K7Q4MD</span>
          <span className="flex items-center gap-2 text-sm text-muted">
            <CategoryIcon category="plastic" size="sm" /> {fmt.category("plastic")} · {t("recycler.pickupsInside", { n: 3 })}
          </span>
        </div>
      </div>
      <div className="grid grid-cols-2 border-t border-line">
        <div className="border-e border-line p-5">
          <div className="text-xs text-muted">{t("recycler.expected")}</div>
          <div className="num mt-1 text-3xl" dir="ltr">{fmt.kg(15.8)}</div>
        </div>
        <div className="p-5">
          <div className="text-xs text-muted">{t("admin.received")}</div>
          <div className="num mt-1 text-3xl" dir="ltr">{fmt.kg(15.6)}</div>
        </div>
      </div>
      <div className="flex items-center gap-3 bg-spark px-5 py-4 text-on-spark">
        <PackageCheck className="size-5" aria-hidden />
        <span className="flex-1 text-sm font-semibold">{t("recycler.resultMatch")}</span>
        <span className="num text-sm font-semibold" dir="ltr">−1.3%</span>
      </div>
    </div>
  );
}

const BARS = [18, 22, 21, 27, 31, 29, 36, 42];

/** Admin: KPIs, weekly bars and the issues queue. */
export function AdminMock() {
  const { t, fmt } = useT();
  return (
    <div className="w-full max-w-[640px] overflow-hidden rounded-xl border border-line bg-bg shadow-e2">
      <div className="flex">
        <div className="hidden w-36 shrink-0 flex-col gap-1 bg-panel p-3 text-on-panel sm:flex">
          <Logo className="mb-3 scale-75 ltr:origin-left rtl:origin-right" />
          {(["overview", "verification", "disputes", "pickups", "rates"] as const).map((k, i) => (
            <span key={k} className={cn("truncate rounded-sm px-2 py-1.5 text-[11px]", i === 0 ? "bg-on-panel/10 font-semibold" : "text-on-panel-muted")}>
              {t(`nav.admin.${k}`)}
            </span>
          ))}
        </div>
        <div className="flex-1 p-4">
          <div className="grid grid-cols-3 gap-2">
            {[
              [t("admin.kpiPickups"), "246", "+18%"],
              [t("admin.kpiKg"), "3,412", "+24%"],
              [t("admin.kpiCompletion"), "91%", "+3%"],
            ].map(([l, v, d]) => (
              <div key={l} className="rounded-md border border-line bg-raised p-2.5">
                <div className="truncate text-[10px] text-muted">{l}</div>
                <div className="num text-xl" dir="ltr">{v}</div>
                <div className="flex items-center gap-0.5 text-[10px] font-semibold text-success">
                  <TrendingUp className="size-3" aria-hidden /> {d}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3 rounded-md border border-line bg-raised p-3">
            <div className="mb-2 text-[11px] font-semibold">{t("admin.chartKgByCat")}</div>
            <div className="flex h-24 items-end gap-1.5" aria-hidden>
              {BARS.map((h, i) => (
                <div key={i} className="flex flex-1 flex-col-reverse overflow-hidden rounded-t-sm" style={{ height: `${(h / 42) * 100}%` }}>
                  {(["plastic", "paper", "metal", "glass", "ewaste"] as CategoryId[]).map((c, j) => (
                    <span key={c} style={{ flex: [5, 4, 2, 1, 0.6][j], backgroundColor: CATEGORY_VAR[c] }} />
                  ))}
                </div>
              ))}
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2 rounded-md bg-danger-soft p-2.5 text-[11px] text-danger">
            <CircleAlert className="size-3.5" aria-hidden />
            <span className="flex-1 font-semibold">{t("admin.openFlags", { n: 1 })} · {t("admin.openDisputes", { n: 1 })}</span>
            <span className="rounded-sm bg-danger px-1.5 py-0.5 font-semibold text-bg">{t("common.resolve")}</span>
          </div>
          <div className="mt-2 text-[10px] text-muted">{fmt.kg(42.6)} · {fmt.category("plastic")}</div>
        </div>
      </div>
    </div>
  );
}

/** Hero composition: phone + floating proof cards. */
export function HeroVisual() {
  const { t } = useT();
  return (
    <div className="relative mx-auto flex h-[640px] w-full max-w-[520px] items-center justify-center">
      <svg viewBox="0 0 520 520" className="absolute inset-0 m-auto size-[520px] max-w-full text-line-strong" aria-hidden>
        <circle cx="260" cy="260" r="240" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="3 7" />
        <circle cx="260" cy="260" r="180" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.6" />
      </svg>
      <div className="relative rotate-[-2deg]">
        <HouseholdMock />
      </div>
      <div className="absolute end-0 top-24 w-[230px] rotate-[3deg] rounded-lg border border-line bg-raised p-4 shadow-e2 sm:-end-6">
        <div className="flex items-center gap-2 text-xs font-semibold text-muted">
          <PackageCheck className="size-4 text-copper" aria-hidden /> {t("site.hero.mockBatch")}
        </div>
        <div className="mt-2 flex items-center gap-2 text-sm font-semibold text-success">
          <span className="grid size-5 place-items-center rounded-full bg-spark text-on-spark">
            <Check className="size-3" strokeWidth={3} aria-hidden />
          </span>
          <span dir="auto">{t("site.hero.mockMatch")}</span>
        </div>
      </div>
      <div className="absolute start-0 bottom-28 flex rotate-[-4deg] items-center gap-2 rounded-full bg-ink py-2 ps-2 pe-4 text-bone shadow-e2 sm:-start-4">
        <span className="grid size-8 place-items-center rounded-full bg-[var(--color-brand-spark)] text-ink">
          <Sparkles className="size-4" aria-hidden />
        </span>
        <span className="num text-lg" dir="auto">{t("site.hero.mockPoints")}</span>
      </div>
    </div>
  );
}
