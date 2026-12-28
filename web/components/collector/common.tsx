"use client";

import Link from "next/link";
import { Check, Clock, MapPin, ShieldCheck, XCircle } from "lucide-react";
import type { ReactNode } from "react";
import { useData, useDataMode, useMe } from "@/lib/data/queries";
import { collectorProfile } from "@/lib/data/selectors";
import { distanceKm } from "@/lib/data/areas";
import { pickupTotals } from "@/lib/domain/pickup";
import { rateFor } from "@/lib/domain/rates";
import type { CategoryRate, Pickup } from "@/lib/domain/types";
import { useT } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";
import { Card, CardBody } from "@/components/ui/card";
import { CategoryIcon } from "@/components/ui/category";
import { PageSkeleton } from "@/components/ui/states";
import { StatusChip } from "@/components/ui/status-chip";
import { useSlotLabel } from "@/components/pickup/parts";

/** Shows the verification screen until an admin approves the collector. */
export function VerifiedOnly({ children }: { children: ReactNode }) {
  const me = useMe();
  const { t } = useT();
  const { demo: DEMO_MODE } = useDataMode();
  const profile = useData((db) => collectorProfile(db, me.id));
  if (profile === undefined) return <PageSkeleton />;
  if (!profile || profile.verification === "verified") return <>{children}</>;
  if (profile.verification === "rejected") {
    return (
      <Card className="mx-auto max-w-lg">
        <CardBody className="flex flex-col items-center py-12 text-center">
          <XCircle className="size-12 text-danger" aria-hidden />
          <h1 className="mt-4 font-display text-2xl">{t("collector.rejectedTitle")}</h1>
          <p className="mt-2 text-muted">{t("collector.rejectedBody")}</p>
        </CardBody>
      </Card>
    );
  }
  const steps = [
    { label: t("collector.pendingStep1"), done: true },
    { label: t("collector.pendingStep2"), done: true },
    { label: t("collector.pendingStep3"), done: false },
  ];
  return (
    <div className="mx-auto max-w-lg" data-testid="verification-pending">
      <Card tone="ink" className="grain overflow-hidden">
        <CardBody className="flex flex-col items-center py-10 text-center">
          <span className="grid size-16 place-items-center rounded-full bg-on-panel/10">
            <ShieldCheck className="size-8 text-[var(--color-brand-copper)]" aria-hidden />
          </span>
          <h1 className="mt-5 font-display text-3xl">{t("collector.pendingTitle")}</h1>
          <p className="mt-2 text-on-panel-muted">{t("collector.pendingBody")}</p>
        </CardBody>
      </Card>
      <ol className="mt-6 flex flex-col gap-3">
        {steps.map((s, i) => (
          <li key={i} className="flex items-center gap-4 rounded-lg border border-line bg-raised p-4">
            <span className={cn("grid size-10 shrink-0 place-items-center rounded-full", s.done ? "bg-spark text-on-spark" : "bg-warning-soft text-warning")}>
              {s.done ? <Check className="size-5" strokeWidth={3} aria-hidden /> : <Clock className="size-5" aria-hidden />}
            </span>
            <span className={cn("text-base font-semibold", !s.done && "text-muted")}>{s.label}</span>
          </li>
        ))}
      </ol>
      {DEMO_MODE && <p className="mt-6 rounded-md bg-info-soft p-4 text-sm text-info">{t("collector.pendingDemoHint")}</p>}
    </div>
  );
}

/** A pickup as the collector sees it: area, distance, slot, materials and value. */
export function RequestCard({
  pickup,
  householdName,
  fromArea,
  rates,
  actions,
  href,
}: {
  pickup: Pickup;
  householdName: string;
  fromArea: string;
  rates: CategoryRate[];
  actions?: ReactNode;
  href?: string;
}) {
  const { t, fmt } = useT();
  const slot = useSlotLabel();
  const totals = pickupTotals(pickup.items);
  const weighed = totals.weighed;
  const value = weighed ? totals.cashPkr : pickup.items.reduce((s, i) => s + i.estimatedKg * rateFor(rates, i.category).householdRatePkr, 0);
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-lg font-semibold">
            <MapPin className="size-5 shrink-0 text-copper" aria-hidden />
            <span className="truncate">{fmt.area(pickup.address.area)}</span>
          </div>
          <p className="mt-0.5 text-sm text-muted">
            {householdName} · <span dir="ltr">{t("common.km", { km: fmt.number(distanceKm(fromArea, pickup.address.area), 1) })}</span>
          </p>
        </div>
        <div className="text-end">
          <div className="num text-2xl" dir="ltr">
            {weighed ? "" : "~"}
            {fmt.kg(weighed ? totals.actualKg : totals.estimatedKg)}
          </div>
          <div className="text-sm font-semibold text-success">{weighed ? fmt.pkr(value) : t("collector.estValue", { amount: fmt.pkr(value) })}</div>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {pickup.items.map((i) => (
          <span key={i.category} className="inline-flex items-center gap-1.5 rounded-full bg-surface py-1 ps-1 pe-3 text-sm font-medium">
            <CategoryIcon category={i.category} size="sm" className="size-6 rounded-full" />
            {fmt.category(i.category)}
          </span>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between gap-2 text-sm">
        <span className="font-medium">{slot(pickup.slot)}</span>
        {pickup.status !== "REQUESTED" && <StatusChip status={pickup.status} />}
      </div>
      {pickup.notes && <p className="mt-3 rounded-md bg-surface px-3 py-2 text-sm text-muted">“{pickup.notes}”</p>}
    </>
  );
  return (
    <Card className="overflow-hidden" data-testid="request-card" data-code={pickup.code}>
      {href ? (
        <Link href={href} className="block p-5 transition-colors hover:bg-fg/[0.02]">
          {body}
        </Link>
      ) : (
        <div className="p-5">{body}</div>
      )}
      {actions && <div className="flex gap-2 border-t border-line p-3">{actions}</div>}
    </Card>
  );
}
