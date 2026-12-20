"use client";

import Link from "next/link";
import { ArrowRight, Banknote, Gift, Leaf, Package, Plus, Recycle, Scale } from "lucide-react";
import { useMe, useData } from "@/lib/data/queries";
import { householdSummary } from "@/lib/data/selectors";
import { pickupTotals } from "@/lib/domain/pickup";
import { CATEGORY_IDS } from "@/lib/domain/types";
import { useT } from "@/lib/i18n/provider";
import { timeOfDay } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardBody, SectionTitle } from "@/components/ui/card";
import { CategoryDot, CATEGORY_VAR } from "@/components/ui/category";
import { StatTile } from "@/components/ui/data-display";
import { LoopCenter, LoopTracker } from "@/components/ui/loop-tracker";
import { EmptyState, PageSkeleton } from "@/components/ui/states";
import { StatusChip, Badge } from "@/components/ui/status-chip";
import { CollectPointsButton } from "@/components/pickup/collect-points";
import { PickupRow } from "@/components/pickup/parts";

export default function HouseholdHome() {
  const me = useMe();
  const { t, fmt } = useT();
  const data = useData((db) => ({ s: householdSummary(db, me.id), users: db.users }));
  if (!data) return <PageSkeleton />;
  const { s } = data;
  const active = s.active[0];
  const collector = active && data.users.find((u) => u.id === active.collectorId);
  const greeting = { morning: "household.greetingMorning", afternoon: "household.greetingAfternoon", evening: "household.greetingEvening" } as const;
  const maxKg = Math.max(1, ...CATEGORY_IDS.map((c) => s.kgByCategory[c]));

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-[30px] leading-tight font-medium tracking-tight sm:text-4xl">{t(greeting[timeOfDay()], { name: me.name.split(" ")[0] })}</h1>
          <p className="mt-1 text-muted">{t("household.dashSub")}</p>
        </div>
        <Button asChild size="lg" className="hidden sm:inline-flex">
          <Link href="/household/book">
            <Plus /> {t("household.bookCta")}
          </Link>
        </Button>
      </div>

      {s.needsConfirmation.map((p) => {
        const c = data.users.find((u) => u.id === p.collectorId);
        return (
          <Link
            key={p.id}
            href={`/household/pickups/${p.id}`}
            className="flex items-center gap-4 rounded-lg bg-warning-soft p-4 transition-transform hover:-translate-y-0.5 sm:p-5"
            data-testid="confirm-banner"
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-warning text-bg">
              <Scale className="size-5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-fg">{t("household.actionNeeded")}</p>
              <p className="text-sm text-fg/75">{t("household.actionNeededBody", { collector: c?.name ?? "", kg: fmt.number(pickupTotals(p.items).actualKg, 1) })}</p>
            </div>
            <ArrowRight className="size-5 shrink-0 text-warning flip-rtl" aria-hidden />
          </Link>
        );
      })}

      {s.pointsReady.filter((r) => !r.held).map(({ pickup, points }) => (
        <div key={pickup.id} className="flex flex-col gap-4 rounded-lg bg-spark p-4 text-on-spark sm:flex-row sm:items-center sm:p-5">
          <div className="flex flex-1 items-center gap-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-[var(--color-brand-spark)]">
              <Recycle className="size-5" aria-hidden />
            </span>
            <div>
              <p className="font-semibold">{t("household.pointsReady", { points: fmt.number(points) })}</p>
              <p className="text-sm opacity-75">{t("notifications.kinds.pickup_delivered", { code: pickup.code })}</p>
            </div>
          </div>
          <CollectPointsButton pickup={pickup} points={points} householdId={me.id} size="md" className="bg-ink text-bone hover:brightness-110" />
        </div>
      ))}

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        {/* Active pickup */}
        <Card tone="ink" className="grain overflow-hidden">
          <CardBody className="flex h-full flex-col gap-6 sm:flex-row sm:items-center">
            {active ? (
              <>
                <div className="mx-auto w-[200px] shrink-0 sm:mx-0 [--bg:var(--panel)] [--fg:var(--on-panel)] [--muted:var(--on-panel-muted)] [--track:#4a4664]">
                  <LoopTracker pickup={active} size="md">
                    <LoopCenter pickup={active} />
                  </LoopTracker>
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-3">
                  <span className="text-xs font-semibold tracking-wider text-on-panel-muted uppercase">{t("household.activeTitle")}</span>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="num text-2xl" dir="ltr">{active.code}</span>
                    <StatusChip status={active.status} />
                  </div>
                  <p className="text-sm text-on-panel-muted">{t(`statusHelp.${active.status}`, { collector: collector?.name ?? "" })}</p>
                  <Button asChild variant="primary" className="mt-2 self-start">
                    <Link href={`/household/pickups/${active.id}`}>
                      {t("household.openPickup")} <ArrowRight className="flip-rtl" />
                    </Link>
                  </Button>
                </div>
              </>
            ) : (
              <div className="flex w-full flex-col items-start gap-4 py-4">
                <span className="text-xs font-semibold tracking-wider text-on-panel-muted uppercase">{t("household.activeTitle")}</span>
                <h2 className="font-display text-3xl">{t("household.noActiveTitle")}</h2>
                <p className="max-w-md text-on-panel-muted">{t("household.noActiveBody")}</p>
                <Button asChild size="lg" data-testid="book-cta">
                  <Link href="/household/book">
                    <Plus /> {t("household.bookCta")}
                  </Link>
                </Button>
              </div>
            )}
          </CardBody>
        </Card>

        {/* Points */}
        <Card className="relative overflow-hidden">
          <CardBody className="flex h-full flex-col justify-between gap-6">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold text-muted">{t("household.pointsBalance")}</span>
              <Gift className="size-[18px] text-copper" aria-hidden />
            </div>
            <div>
              <div className="num text-6xl leading-none font-medium tracking-tight" dir="ltr" data-testid="points-balance">
                {fmt.number(s.balance)}
              </div>
              <p className="mt-2 text-sm text-muted">{t("rewards.lifetime", { points: fmt.points(s.lifetime) })}</p>
            </div>
            <Button asChild variant="outline">
              <Link href="/household/rewards">
                {t("household.redeem")} <ArrowRight className="flip-rtl" />
              </Link>
            </Button>
          </CardBody>
          <svg viewBox="0 0 100 100" className="pointer-events-none absolute -end-10 -top-10 size-40 text-spark opacity-40" aria-hidden>
            <circle cx="50" cy="50" r="38" fill="none" stroke="currentColor" strokeWidth="10" strokeDasharray="190 50" strokeLinecap="round" />
          </svg>
        </Card>
      </div>

      {/* Impact */}
      <section>
        <SectionTitle>{t("household.impactTitle")}</SectionTitle>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatTile label={t("household.kgRecycled")} value={fmt.number(s.totalKg, 1)} unit={t("common.kg")} icon={Recycle} />
          <StatTile
            label={t("household.co2Avoided")}
            value={fmt.number(s.co2Kg, 0)}
            unit={t("common.kg")}
            badge={<Badge tone="warning">{t("common.estimateBadge")}</Badge>}
            hint={t("household.co2Note")}
          />
          <StatTile label={t("household.pickupsDone")} value={fmt.number(s.completed)} icon={Package} />
          <StatTile label={t("household.cashReceived")} value={fmt.number(s.cashPkr)} unit={t("common.pkr")} icon={Banknote} />
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-[1fr_1.5fr]">
        <Card>
          <CardBody>
            <SectionTitle>{t("household.byMaterial")}</SectionTitle>
            <ul className="flex flex-col gap-3.5">
              {CATEGORY_IDS.map((c) => (
                <li key={c}>
                  <div className="mb-1.5 flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2">
                      <CategoryDot category={c} /> {fmt.category(c)}
                    </span>
                    <span className="num font-medium" dir="ltr">{fmt.kg(s.kgByCategory[c])}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-surface">
                    <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${(s.kgByCategory[c] / maxKg) * 100}%`, backgroundColor: CATEGORY_VAR[c] }} />
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-5 flex items-start gap-2 text-xs text-muted">
              <Leaf className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              {t("household.co2Note")}
            </p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="pb-3">
            <SectionTitle
              action={
                <Link href="/household/pickups" className="text-sm font-semibold text-copper-fg hover:underline">
                  {t("common.viewAll")}
                </Link>
              }
            >
              {t("household.recentTitle")}
            </SectionTitle>
            {s.pickups.length === 0 ? (
              <EmptyState icon={Package} title={t("household.noPickupsTitle")} body={t("household.noPickupsBody")} compact />
            ) : (
              <div className="-mx-3 flex flex-col divide-y divide-line sm:-mx-4">
                {s.pickups.slice(0, 5).map((p) => (
                  <PickupRow key={p.id} pickup={p} href={`/household/pickups/${p.id}`} />
                ))}
              </div>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
