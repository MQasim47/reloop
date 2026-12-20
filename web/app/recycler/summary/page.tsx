"use client";

import { AlertTriangle, Boxes, Scale, Sigma } from "lucide-react";
import { useData, useMe } from "@/lib/data/queries";
import { recyclerByUser } from "@/lib/data/selectors";
import { monthlyByMaterial } from "@/lib/domain/stats";
import { CATEGORY_IDS, type CategoryId } from "@/lib/domain/types";
import { useT } from "@/lib/i18n/provider";
import { Card, CardBody, PageHeader, SectionTitle } from "@/components/ui/card";
import { MaterialShare, MaterialStack } from "@/components/ui/charts";
import { Avatar, StatTile } from "@/components/ui/data-display";
import { PageSkeleton } from "@/components/ui/states";

export default function RecyclerSummary() {
  const me = useMe();
  const { t, fmt } = useT();
  const data = useData((db) => {
    const recycler = recyclerByUser(db, me.id);
    if (!recycler) return { recycler: null };
    const now = new Date();
    const months = monthlyByMaterial(db.batches, recycler.id, now, 3);
    const received = db.batches.filter((b) => b.recyclerId === recycler.id && b.receivedKg !== undefined);
    const thisMonth = received.filter((b) => {
      const d = new Date(b.receivedAt!);
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    });
    const byCollector = new Map<string, number>();
    for (const b of received) byCollector.set(b.collectorId, (byCollector.get(b.collectorId) ?? 0) + (b.receivedKg ?? 0));
    const top = [...byCollector.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([id, kg]) => ({ name: db.users.find((u) => u.id === id)?.name ?? "", kg }));
    const totals = Object.fromEntries(CATEGORY_IDS.map((c) => [c, months.reduce((s, m) => s + m[c], 0)])) as Record<CategoryId, number>;
    return {
      recycler,
      months,
      totals,
      top,
      monthKg: thisMonth.reduce((s, b) => s + (b.receivedKg ?? 0), 0),
      monthBatches: thisMonth.length,
      totalKg: received.reduce((s, b) => s + (b.receivedKg ?? 0), 0),
      flaggedRate: received.length ? received.filter((b) => b.status === "FLAGGED" || b.status === "RESOLVED").length / received.length : 0,
    };
  });
  if (!data || !data.recycler) return <PageSkeleton />;
  const maxTop = Math.max(1, ...data.top.map((x) => x.kg));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t("recycler.summaryTitle")} description={t("recycler.summaryBody")} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile icon={Scale} label={t("recycler.thisMonth")} value={fmt.number(data.monthKg, 0)} unit={t("common.kg")} />
        <StatTile icon={Boxes} label={t("recycler.batchesThisMonth")} value={fmt.number(data.monthBatches)} />
        <StatTile icon={Sigma} label={t("recycler.totalReceived")} value={fmt.number(data.totalKg, 0)} unit={t("common.kg")} />
        <StatTile icon={AlertTriangle} label={t("recycler.flaggedRate")} value={fmt.percent(data.flaggedRate, 0)} />
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card>
          <CardBody>
            <MaterialStack
              title={t("recycler.chartMonthly")}
              rows={data.months.map((m) => ({
                label: fmt.date(m.month, "month"),
                byCategory: { plastic: m.plastic, paper: m.paper, metal: m.metal, glass: m.glass, ewaste: m.ewaste },
              }))}
              format={(n) => fmt.number(n, 0)}
              height={380}
            />
          </CardBody>
        </Card>
        <div className="flex flex-col gap-6">
          <Card>
            <CardBody>
              <MaterialShare title={t("admin.chartShare")} totals={data.totals} format={(n) => fmt.kg(n)} />
            </CardBody>
          </Card>
          <Card>
            <CardBody>
              <SectionTitle>{t("recycler.topCollectors")}</SectionTitle>
              <ul className="flex flex-col gap-3">
                {data.top.map((c) => (
                  <li key={c.name} className="flex items-center gap-3">
                    <Avatar name={c.name} className="size-9" />
                    <div className="min-w-0 flex-1">
                      <div className="flex justify-between gap-2 text-sm">
                        <span className="truncate font-medium">{c.name}</span>
                        <span className="num text-muted" dir="ltr">
                          {fmt.kg(c.kg)}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 rounded-full bg-surface">
                        <div className="h-full rounded-full bg-copper" style={{ width: `${(c.kg / maxTop) * 100}%` }} />
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
