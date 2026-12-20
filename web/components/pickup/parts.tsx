"use client";

import Link from "next/link";
import { BadgeCheck, ChevronRight, MapPin, Phone, Star } from "lucide-react";
import type { ReactNode } from "react";
import { VEHICLES_UR } from "@/lib/data/areas";
import { itemAmountPkr, pickupTotals } from "@/lib/domain/pickup";
import { LOOP_STAGES } from "@/lib/domain/status";
import type { Collector, Pickup, PickupEvent, User } from "@/lib/domain/types";
import { useData } from "@/lib/data/queries";
import type { TKey } from "@/lib/i18n/core";
import { useT } from "@/lib/i18n/provider";
import { cn, parseDayKey } from "@/lib/utils";
import { Avatar } from "@/components/ui/data-display";
import { CategoryIcon } from "@/components/ui/category";
import { LoopTracker } from "@/components/ui/loop-tracker";
import { StatusChip } from "@/components/ui/status-chip";

/** "Tue 23 Dec · Morning (9 am – 12 pm)" */
export function useSlotLabel() {
  const { t, fmt } = useT();
  return (slot: Pickup["slot"], withTime = true) =>
    `${fmt.date(parseDayKey(slot.date), "day")} · ${t(`windows.${slot.window}`)}${withTime ? ` (${t(`windows.${slot.window}Time`)})` : ""}`;
}

/** One pickup in a list: mini loop, code, materials, weight, status. */
export function PickupRow({ pickup, href, showHousehold }: { pickup: Pickup; href: string; showHousehold?: string }) {
  const { fmt } = useT();
  const slot = useSlotLabel();
  const totals = pickupTotals(pickup.items);
  const kg = totals.weighed || totals.actualKg > 0 ? totals.actualKg : totals.estimatedKg;
  return (
    <Link
      href={href}
      className="group flex items-center gap-4 rounded-md px-3 py-3.5 transition-colors hover:bg-fg/[0.03] sm:px-4"
      data-testid="pickup-row"
      data-code={pickup.code}
    >
      <LoopTracker pickup={pickup} size="sm" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="num text-[15px] font-semibold" dir="ltr">{pickup.code}</span>
          <StatusChip status={pickup.status} />
        </div>
        <div className="mt-1 truncate text-[13px] text-muted">
          {showHousehold ? `${showHousehold} · ` : ""}
          {slot(pickup.slot, false)}
        </div>
      </div>
      <div className="hidden items-center -space-x-1.5 sm:flex rtl:space-x-reverse">
        {pickup.items.map((i) => (
          <CategoryIcon key={i.category} category={i.category} size="sm" className="ring-2 ring-bg" />
        ))}
      </div>
      <div className="text-end">
        <div className="num text-[15px] font-medium whitespace-nowrap" dir="ltr">
          {totals.weighed ? "" : "~"}
          {fmt.kg(kg)}
        </div>
        {totals.cashPkr > 0 && <div className="text-xs whitespace-nowrap text-muted">{fmt.pkr(totals.cashPkr)}</div>}
      </div>
      <ChevronRight className="size-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" aria-hidden />
    </Link>
  );
}

/** Materials table: estimate vs actual, rate and amount. */
export function ItemsTable({ pickup }: { pickup: Pickup }) {
  const { t, fmt } = useT();
  const totals = pickupTotals(pickup.items);
  const weighed = pickup.items.some((i) => i.actualKg !== undefined);
  return (
    <div>
      <div className="grid grid-cols-[1fr_auto_auto] gap-x-4 border-b border-line pb-2 text-xs font-semibold tracking-wide text-muted uppercase sm:grid-cols-[1fr_auto_auto_auto]">
        <span>{t("common.material")}</span>
        <span className="text-end">{t("pickup.estimatedKg")}</span>
        {weighed && <span className="text-end">{t("pickup.actualKg")}</span>}
        {weighed && <span className="hidden text-end sm:block">{t("pickup.amount")}</span>}
      </div>
      {pickup.items.map((i) => {
        const diff = i.actualKg !== undefined && i.estimatedKg > 0 ? i.actualKg - i.estimatedKg : 0;
        return (
          <div key={i.category} className="grid grid-cols-[1fr_auto_auto] items-center gap-x-4 border-b border-line py-3 sm:grid-cols-[1fr_auto_auto_auto]">
            <span className="flex min-w-0 items-center gap-2.5">
              <CategoryIcon category={i.category} size="sm" />
              <span className="truncate text-sm font-medium">{fmt.category(i.category)}</span>
            </span>
            <span className="num text-end text-sm text-muted" dir="ltr">{i.estimatedKg ? fmt.kg(i.estimatedKg) : "—"}</span>
            {weighed && (
              <span className="text-end">
                <span className="num block text-[15px] font-semibold" dir="ltr">{fmt.kg(i.actualKg ?? 0)}</span>
                {i.ratePkr !== undefined && (
                  <span className="block text-[11px] text-muted">
                    {fmt.pkr(i.ratePkr)}/{t("common.kg")}
                    {Math.abs(diff) >= 0.1 && i.estimatedKg > 0 && (
                      <span className={cn("ms-1 font-semibold", diff > 0 ? "text-success" : "text-warning")} dir="ltr">
                        {diff > 0 ? "+" : "−"}
                        {fmt.number(Math.abs(diff), 1)}
                      </span>
                    )}
                  </span>
                )}
              </span>
            )}
            {weighed && <span className="num hidden text-end text-[15px] font-semibold sm:block" dir="ltr">{fmt.pkr(itemAmountPkr(i))}</span>}
          </div>
        );
      })}
      <div className="flex items-center justify-between pt-3 text-sm">
        <span className="font-semibold">{t("common.total")}</span>
        <span className="flex items-baseline gap-4">
          <span className="num text-muted" dir="ltr">{weighed ? fmt.kg(totals.actualKg) : `~${fmt.kg(totals.estimatedKg)}`}</span>
          {weighed && <span className="num text-lg font-semibold" dir="ltr">{fmt.pkr(totals.cashPkr)}</span>}
        </span>
      </div>
    </div>
  );
}

/** Vertical timeline of status events. */
export function Timeline({ pickup }: { pickup: Pickup }) {
  const { t, fmt } = useT();
  const users = useData((db) => db.users) ?? [];
  const name = (id: string) => users.find((u) => u.id === id)?.name.split(" ")[0] ?? "";
  const totals = pickupTotals(pickup.items);
  const label = (e: PickupEvent) => {
    const params = { name: name(e.by), kg: fmt.number(totals.actualKg, 1), amount: fmt.pkr(totals.cashPkr) };
    return t(`pickup.events.${e.status}` as TKey, params);
  };
  const events = [...pickup.events].reverse();
  return (
    <ol className="relative">
      {events.map((e, i) => {
        const closed = e.status === "DELIVERED" || e.status === "REWARDED";
        const bad = e.status === "DISPUTED" || e.status === "CANCELLED";
        return (
          <li key={`${e.status}-${e.at}`} className="relative flex gap-3.5 pb-5 last:pb-0">
            {i < events.length - 1 && <span className="absolute start-[7px] top-5 bottom-0 w-px bg-line-strong" aria-hidden />}
            <span
              className={cn(
                "relative mt-1 size-[15px] shrink-0 rounded-full border-[3px] border-bg ring-1",
                i === 0 ? (closed ? "bg-spark ring-success" : bad ? "bg-danger ring-danger" : "bg-copper ring-copper") : "bg-line-strong ring-line-strong",
              )}
              aria-hidden
            />
            <div className="min-w-0">
              <p className={cn("text-sm", i === 0 ? "font-semibold text-fg" : "text-fg/85")}>{label(e)}</p>
              {e.note && e.status !== "DISPUTED" && <p className="mt-0.5 text-[13px] text-muted">“{e.note}”</p>}
              <p className="mt-0.5 text-xs text-muted">{fmt.date(e.at, "dayTime")}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function CollectorCard({ user, collector, action }: { user: User; collector?: Collector; action?: ReactNode }) {
  const { t, fmt, locale } = useT();
  return (
    <div className="flex items-center gap-3.5">
      <Avatar name={user.name} tone="copper" className="size-12 text-base" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="truncate font-semibold">{user.name}</span>
          {collector?.verification === "verified" && <BadgeCheck className="size-4 shrink-0 text-success" aria-label={t("verification.verified")} />}
        </div>
        {collector && (
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 text-[13px] text-muted">
            <span className="inline-flex items-center gap-1">
              <Star className="size-3.5 fill-copper text-copper" aria-hidden />
              <span dir="ltr">{fmt.number(collector.rating, 1)}</span>
            </span>
            <span>{locale === "ur" ? VEHICLES_UR[collector.vehicle] ?? collector.vehicle : collector.vehicle}</span>
            <span>{t("pickup.yearsActive", { years: collector.yearsActive })}</span>
          </div>
        )}
      </div>
      {action ?? (
        <a
          href={`tel:${user.phone.replace(/\s/g, "")}`}
          className="grid size-11 shrink-0 place-items-center rounded-full border border-field/50 text-fg transition-colors hover:border-fg"
          aria-label={`${t("common.call")} ${user.name}`}
        >
          <Phone className="size-[18px]" />
        </a>
      )}
    </div>
  );
}

export function AddressLine({ pickup, className }: { pickup: Pickup; className?: string }) {
  const { fmt } = useT();
  return (
    <span className={cn("inline-flex items-start gap-1.5", className)}>
      <MapPin className="mt-0.5 size-4 shrink-0 text-copper" aria-hidden />
      <span>
        {pickup.address.line}, {fmt.area(pickup.address.area)}
        {pickup.address.landmark && <span className="block text-muted">{pickup.address.landmark}</span>}
      </span>
    </span>
  );
}

export const LOOP_STAGE_COUNT = LOOP_STAGES.length;
