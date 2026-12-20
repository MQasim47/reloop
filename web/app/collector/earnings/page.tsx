"use client";

import { Banknote, Scale, TrendingUp, Truck } from "lucide-react";
import { useState } from "react";
import { useData, useMe } from "@/lib/data/queries";
import { collectorEarnings, startOfWeek, weeklySeries } from "@/lib/domain/stats";
import { useT } from "@/lib/i18n/provider";
import { Card, CardBody, PageHeader } from "@/components/ui/card";
import { MaterialStack } from "@/components/ui/charts";
import { Segmented } from "@/components/ui/controls";
import { StatTile } from "@/components/ui/data-display";
import { PageSkeleton } from "@/components/ui/states";
import { VerifiedOnly } from "@/components/collector/common";

type Period = "week" | "month" | "all";

function since(period: Period): Date | undefined {
  const now = new Date();
  if (period === "week") return startOfWeek(now);
  if (period === "month") return new Date(now.getFullYear(), now.getMonth(), 1);
  return undefined;
}

function Earnings() {
  const me = useMe();
  const { t, fmt } = useT();
  const [period, setPeriod] = useState<Period>("month");
  const data = useData((db) => ({
    earnings: collectorEarnings(db.pickups, db.batches, db.rates, me.id, since(period)),
    weekly: weeklySeries(
      db.pickups.filter((p) => p.collectorId === me.id),
      new Date(),
      8,
    ),
  }));
  if (!data) return <PageSkeleton />;
  const e = data.earnings;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t("collector.earningsTitle")}
        actions={
          <Segmented<Period>
            value={period}
            onChange={setPeriod}
            label={t("collector.earningsTitle")}
            options={[
              { value: "week", label: t("collector.periodWeek") },
              { value: "month", label: t("collector.periodMonth") },
              { value: "all", label: t("collector.periodAll") },
            ]}
          />
        }
      />

      <Card tone="ink" className="grain overflow-hidden">
        <CardBody className="flex flex-col gap-1 py-8">
          <span className="text-sm text-on-panel-muted">{t("collector.margin")}</span>
          <span className="num text-[56px] leading-none text-[var(--color-brand-spark)]" data-testid="margin">
            {fmt.pkr(e.marginPkr)}
          </span>
          <span className="mt-2 max-w-md text-sm text-on-panel-muted">{t("collector.marginNote")}</span>
        </CardBody>
      </Card>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile icon={Scale} label={t("collector.kgCollected")} value={fmt.number(e.kgCollected, 1)} unit={t("common.kg")} />
        <StatTile icon={Banknote} label={t("collector.cashPaid")} value={fmt.number(e.cashPaidPkr)} unit={t("common.pkr")} />
        <StatTile icon={TrendingUp} label={t("collector.partnerValue")} value={fmt.number(e.partnerValuePkr)} unit={t("common.pkr")} />
        <StatTile icon={Truck} label={t("collector.pending")} value={fmt.number(e.pendingValuePkr)} unit={t("common.pkr")} />
      </div>

      <Card>
        <CardBody>
          <MaterialStack
            title={t("collector.weeklyKg")}
            rows={data.weekly.map((w) => ({ label: fmt.date(w.weekStart, "short"), byCategory: w.byCategory }))}
            format={(n) => fmt.number(n, 0)}
          />
        </CardBody>
      </Card>
    </div>
  );
}

export default function CollectorEarningsPage() {
  return (
    <VerifiedOnly>
      <Earnings />
    </VerifiedOnly>
  );
}
