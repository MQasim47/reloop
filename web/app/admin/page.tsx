"use client";

import Link from "next/link";
import { AlertTriangle, ArrowRight, CheckCircle2, Clock, Download, Gauge, Home, Inbox, MessageSquareWarning, Package, Scale, ShieldCheck, Truck } from "lucide-react";
import { toast } from "sonner";
import { PRODUCT } from "@/lib/config";
import { useData } from "@/lib/data/queries";
import { pickupTotals } from "@/lib/domain/pickup";
import { avgRequestToPickupHours, completionRate, emptyByCategory, weeklySeries } from "@/lib/domain/stats";
import { isSettled } from "@/lib/domain/status";
import { CATEGORY_IDS, type Pickup } from "@/lib/domain/types";
import { useT } from "@/lib/i18n/provider";
import { Button } from "@/components/ui/button";
import { Card, CardBody, PageHeader, SectionTitle } from "@/components/ui/card";
import { MaterialShare, MaterialStack, SimpleBars } from "@/components/ui/charts";
import { StatTile } from "@/components/ui/data-display";
import { PageSkeleton } from "@/components/ui/states";
import { StatusChip } from "@/components/ui/status-chip";
import { exportBatches, exportPickups, exportUsers } from "@/components/admin/exports";

const DAY = 86_400_000;

function inWindow(p: Pickup, from: number, to: number) {
  const at = Date.parse(p.createdAt);
  return at >= from && at < to;
}

export default function AdminOverview() {
  const { t, fmt, pick } = useT();
  const data = useData((db) => {
    const now = new Date();
    const n = now.getTime();
    const cur = db.pickups.filter((p) => inWindow(p, n - 28 * DAY, n + DAY));
    const prev = db.pickups.filter((p) => inWindow(p, n - 56 * DAY, n - 28 * DAY));
    const kg = (list: Pickup[]) => list.filter((p) => isSettled(p.status)).reduce((s, p) => s + pickupTotals(p.items).actualKg, 0);
    const recent = db.pickups.filter((p) => inWindow(p, n - 56 * DAY, n + DAY));
    const shareTotals = emptyByCategory();
    const weekly = weeklySeries(db.pickups, now, 8);
    for (const w of weekly) for (const c of CATEGORY_IDS) shareTotals[c] += w.byCategory[c];
    const activity = db.pickups
      .flatMap((p) => p.events.map((e) => ({ pickup: p, event: e })))
      .sort((a, b) => Date.parse(b.event.at) - Date.parse(a.event.at))
      .slice(0, 8);
    return {
      db,
      pickupsCur: cur.length,
      pickupsPrev: prev.length,
      kgCur: kg(cur),
      kgPrev: kg(prev),
      households: new Set(recent.map((p) => p.householdId)).size,
      collectors: new Set(recent.map((p) => p.collectorId).filter(Boolean)).size,
      completion: completionRate(recent),
      avgHours: avgRequestToPickupHours(recent),
      pendingVerifications: db.collectors.filter((c) => c.verification === "pending").length + db.recyclers.filter((r) => r.verification === "pending").length,
      openDisputes: db.disputes.filter((d) => d.status === "open").length,
      openFlags: db.batches.filter((b) => b.status === "FLAGGED").length,
      openInquiries: db.inquiries.filter((i) => !i.handled).length,
      weekly,
      shareTotals,
      activity,
    };
  });
  if (!data) return <PageSkeleton rows={4} />;
  const delta = (a: number, b: number) => (b > 0 ? (a - b) / b : undefined);
  const issues = data.openDisputes + data.openFlags + data.pendingVerifications;
  const weekLabel = (iso: string) => fmt.date(iso, "short");
  const name = (id: string) => data.db.users.find((u) => u.id === id)?.name ?? "";
  const doExport = (fn: () => void) => {
    fn();
    toast.success(t("toast.exported"));
  };

  const attention = [
    { n: data.pendingVerifications, label: t("admin.pendingVerifications", { n: data.pendingVerifications }), href: "/admin/verification", icon: ShieldCheck },
    { n: data.openDisputes, label: t("admin.openDisputes", { n: data.openDisputes }), href: "/admin/disputes", icon: MessageSquareWarning },
    { n: data.openFlags, label: t("admin.openFlags", { n: data.openFlags }), href: "/admin/disputes?tab=flags", icon: AlertTriangle },
    { n: data.openInquiries, label: t("admin.inquiriesTitle"), href: "/admin/inquiries", icon: Inbox },
  ].filter((a) => a.n > 0);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t("admin.overviewTitle")}
        description={t("admin.overviewBody", { city: pick(PRODUCT.pilotCity) })}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => doExport(() => exportPickups(data.db))} data-testid="export-pickups">
              <Download className="size-4" aria-hidden />
              {t("admin.exportPickups")}
            </Button>
            <Button variant="outline" size="sm" onClick={() => doExport(() => exportUsers(data.db))}>
              <Download className="size-4" aria-hidden />
              {t("admin.exportUsers")}
            </Button>
            <Button variant="outline" size="sm" onClick={() => doExport(() => exportBatches(data.db))}>
              <Download className="size-4" aria-hidden />
              {t("admin.exportBatches")}
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" data-testid="admin-kpis">
        <StatTile
          icon={Package}
          label={t("admin.kpiPickups")}
          value={fmt.number(data.pickupsCur)}
          delta={delta(data.pickupsCur, data.pickupsPrev)}
          deltaLabel={t("admin.vsPrev")}
        />
        <StatTile
          icon={Scale}
          label={t("admin.kpiKg")}
          value={fmt.number(data.kgCur, 0)}
          unit={t("common.kg")}
          delta={delta(data.kgCur, data.kgPrev)}
          deltaLabel={t("admin.vsPrev")}
        />
        <StatTile icon={Home} label={t("admin.kpiUsers")} value={fmt.number(data.households)} />
        <StatTile icon={Truck} label={t("admin.kpiCollectors")} value={fmt.number(data.collectors)} />
        <StatTile icon={Gauge} label={t("admin.kpiCompletion")} value={fmt.percent(data.completion, 0)} />
        <StatTile icon={Clock} label={t("admin.kpiAvgTime")} value={data.avgHours === null ? "—" : fmt.number(data.avgHours, 1)} unit={t("common.hoursUnit")} />
        <StatTile icon={AlertTriangle} label={t("admin.kpiOpenIssues")} value={fmt.number(issues)} className="col-span-2" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card>
          <CardBody>
            <MaterialStack title={t("admin.chartKgByCat")} rows={data.weekly.map((w) => ({ label: weekLabel(w.weekStart), byCategory: w.byCategory }))} format={(n) => fmt.number(n, 0)} height={280} />
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <SectionTitle>{t("admin.needsAttention")}</SectionTitle>
            {attention.length === 0 ? (
              <p className="flex items-center gap-2 text-sm text-success">
                <CheckCircle2 className="size-5" aria-hidden />
                {t("admin.allClear")}
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {attention.map((a) => (
                  <li key={a.href}>
                    <Link href={a.href} className="flex items-center gap-3 rounded-md bg-surface p-3 text-sm font-medium transition-colors hover:bg-line">
                      <a.icon className="size-5 text-copper" aria-hidden />
                      <span className="flex-1">{a.label}</span>
                      <span className="num rounded-full bg-copper px-2 text-on-copper">{fmt.number(a.n)}</span>
                      <ArrowRight className="size-4 text-muted flip-rtl" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardBody>
            <SimpleBars title={t("admin.chartWeekly")} rows={data.weekly.map((w) => ({ label: weekLabel(w.weekStart), value: w.pickups }))} format={(n) => fmt.number(n)} valueLabel={t("common.pickups")} />
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <MaterialShare title={t("admin.chartShare")} totals={data.shareTotals} format={(n) => fmt.kg(n)} />
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <SectionTitle>{t("admin.recentActivity")}</SectionTitle>
            <ul className="flex flex-col gap-3">
              {data.activity.map(({ pickup, event }) => (
                <li key={`${pickup.id}-${event.status}-${event.at}`}>
                  <Link href={`/admin/pickups/${pickup.id}`} className="flex items-center gap-3 text-sm hover:opacity-80">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="num font-semibold" dir="ltr">{pickup.code}</span>
                        <StatusChip status={event.status} />
                      </div>
                      <p className="truncate text-xs text-muted">
                        {name(event.by)} · {fmt.relative(event.at)}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
