"use client";

import Link from "next/link";
import QRCode from "qrcode";
import { AlertTriangle, ArrowLeft, CheckCircle2, PackageSearch, ScanLine } from "lucide-react";
import { useMemo } from "react";
import { useData, useMe } from "@/lib/data/queries";
import { batchQrPayload } from "@/lib/domain/batch";
import { MISMATCH_THRESHOLD } from "@/lib/domain/rates";
import type { Batch } from "@/lib/domain/types";
import { useT } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardBody, SectionTitle } from "@/components/ui/card";
import { CategoryIcon } from "@/components/ui/category";
import { KeyValue } from "@/components/ui/data-display";
import { EmptyState, PageSkeleton } from "@/components/ui/states";
import { BatchChip, StatusChip } from "@/components/ui/status-chip";

/** QR rendered as one SVG path in currentColor, so it follows the theme tokens. */
export function QrCode({ value, className, label }: { value: string; className?: string; label: string }) {
  const { size, d } = useMemo(() => {
    const qr = QRCode.create(value, { errorCorrectionLevel: "M" });
    const n = qr.modules.size;
    let path = "";
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        if (qr.modules.data[y * n + x]) path += `M${x} ${y}h1v1h-1z`;
      }
    }
    return { size: n, d: path };
  }, [value]);
  return (
    <svg viewBox={`-2 -2 ${size + 4} ${size + 4}`} className={className} role="img" aria-label={label} shapeRendering="crispEdges">
      <rect x={-2} y={-2} width={size + 4} height={size + 4} className="fill-bone" />
      <path d={d} className="fill-ink" />
    </svg>
  );
}

export function WeightCheck({ batch }: { batch: Batch }) {
  const { t, fmt } = useT();
  if (batch.receivedKg === undefined || batch.variance === undefined) return null;
  const flagged = Math.abs(batch.variance) > MISMATCH_THRESHOLD;
  return (
    <Card tone={flagged && batch.status === "FLAGGED" ? "outline" : "paper"} className={cn(flagged && batch.status === "FLAGGED" && "border-danger/40 bg-danger-soft/40")}>
      <CardBody>
        <div className="flex items-center gap-2">
          {flagged ? <AlertTriangle className="size-5 text-danger" aria-hidden /> : <CheckCircle2 className="size-5 text-success" aria-hidden />}
          <h3 className="font-semibold">{flagged ? t("recycler.resultFlag") : t("recycler.resultMatch")}</h3>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-3 text-center">
          <div className="rounded-md bg-surface p-3">
            <div className="text-xs text-muted">{t("admin.expected")}</div>
            <div className="num mt-1 text-xl" dir="ltr">{fmt.kg(batch.totalKg)}</div>
          </div>
          <div className="rounded-md bg-surface p-3">
            <div className="text-xs text-muted">{t("admin.received")}</div>
            <div className="num mt-1 text-xl" dir="ltr">{fmt.kg(batch.receivedKg)}</div>
          </div>
          <div className={cn("rounded-md p-3", flagged ? "bg-danger-soft text-danger" : "bg-success-soft text-success")}>
            <div className="text-xs opacity-80">{t("collector.variance")}</div>
            <div className="num mt-1 text-xl" dir="ltr" data-testid="batch-variance">{fmt.percent(batch.variance, 1, true)}</div>
          </div>
        </div>
        {batch.resolution && (
          <div className="mt-4 rounded-md bg-surface p-3 text-sm">
            <div className="text-xs font-semibold text-muted">{t("recycler.resolutionNote")}</div>
            <p className="mt-1">{batch.resolution.note}</p>
            <p className="mt-1 text-xs text-muted">{fmt.date(batch.resolution.at, "medium")}</p>
          </div>
        )}
      </CardBody>
    </Card>
  );
}

export function BatchDetail({ batchId, scope, backHref }: { batchId: string; scope: "collector" | "recycler" | "admin"; backHref: string }) {
  const me = useMe();
  const { t, fmt } = useT();
  const data = useData((db) => {
    const batch = db.batches.find((b) => b.id === batchId);
    const recycler = batch && db.recyclers.find((r) => r.id === batch.recyclerId);
    const allowed =
      batch &&
      (scope === "admin" || (scope === "collector" && batch.collectorId === me.id) || (scope === "recycler" && recycler?.userId === me.id));
    if (!batch || !allowed) return { batch: null };
    return {
      batch,
      recycler,
      collector: db.users.find((u) => u.id === batch.collectorId),
      pickups: batch.items.map((i) => ({ item: i, pickup: db.pickups.find((p) => p.id === i.pickupId) })),
      users: db.users,
    };
  });

  if (!data) return <PageSkeleton />;
  if (!data.batch) {
    return (
      <EmptyState
        icon={PackageSearch}
        title={t("states.batchNotFound")}
        body={t("states.batchNotFoundBody")}
        action={
          <Button asChild variant="outline">
            <Link href={backHref}>{t("common.back")}</Link>
          </Button>
        }
      />
    );
  }
  const { batch, recycler, collector, pickups } = data;
  const showQr = scope === "collector" && batch.status === "IN_TRANSIT";

  return (
    <div className="flex flex-col gap-6">
      <Link href={backHref} className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-muted hover:text-fg">
        <ArrowLeft className="size-4 flip-rtl" aria-hidden />
        {t("common.back")}
      </Link>
      <div className="flex flex-wrap items-center gap-4">
        <CategoryIcon category={batch.category} size="lg" />
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-[28px] leading-tight sm:text-[34px]">
            {t("common.batch")} <span className="num" dir="ltr">{batch.code}</span>
          </h1>
          <p className="text-muted">
            {fmt.category(batch.category)} · {t("recycler.created", { date: fmt.date(batch.createdAt, "medium") })}
          </p>
        </div>
        <BatchChip status={batch.status} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-6">
          {showQr && (
            <Card tone="ink" className="grain overflow-hidden" data-testid="batch-qr">
              <CardBody className="flex flex-col items-center text-center">
                <h2 className="font-display text-xl">{t("collector.showRecycler")}</h2>
                <p className="mt-1 max-w-xs text-sm text-on-panel-muted">{t("collector.showRecyclerBody")}</p>
                <div className="mt-5 rounded-xl bg-bone p-3">
                  <QrCode value={batchQrPayload(batch.code)} className="size-56 text-ink" label={`${t("common.batch")} ${batch.code}`} />
                </div>
                <div className="num mt-5 text-[40px] leading-none tracking-[0.2em]" dir="ltr" data-testid="batch-code">
                  {batch.code}
                </div>
                <div className="mt-3 text-sm text-on-panel-muted">
                  <span className="num" dir="ltr" data-testid="batch-total" data-kg={batch.totalKg}>{fmt.kg(batch.totalKg)}</span> · {recycler?.name}
                </div>
              </CardBody>
            </Card>
          )}
          {scope === "recycler" && batch.status === "IN_TRANSIT" && (
            <Button asChild size="xl" className="w-full">
              <Link href={`/recycler/receive?code=${batch.code}`}>
                <ScanLine className="size-5" aria-hidden />
                {t("recycler.receive")}
              </Link>
            </Button>
          )}
          <WeightCheck batch={batch} />
          <Card>
            <CardBody className="flex flex-col gap-3">
              <KeyValue label={t("collector.deliverTo")}>{recycler?.name}</KeyValue>
              {recycler && <KeyValue label={t("common.where")}>{recycler.address}</KeyValue>}
              <KeyValue label={t("common.collector")}>{collector?.name}</KeyValue>
              <KeyValue label={t("admin.expected")}>
                <span className="num" dir="ltr">{fmt.kg(batch.totalKg)}</span>
              </KeyValue>
              {batch.receivedAt && <KeyValue label={t("batchStatus.RECEIVED")}>{fmt.date(batch.receivedAt, "dayTime")}</KeyValue>}
            </CardBody>
          </Card>
        </div>

        <section>
          <SectionTitle>
            {t("collector.batchContents")} <span className="num text-muted">({pickups.length})</span>
          </SectionTitle>
          <Card className="divide-y divide-line overflow-hidden">
            {pickups.map(({ item, pickup }) => {
              const body = (
                <>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="num font-semibold" dir="ltr">{pickup?.code}</span>
                      {pickup && <StatusChip status={pickup.status} />}
                    </div>
                    <p className="truncate text-sm text-muted">
                      {pickup && fmt.area(pickup.address.area)}
                      {scope !== "recycler" && pickup && ` · ${data.users.find((u) => u.id === pickup.householdId)?.name ?? ""}`}
                    </p>
                  </div>
                  <span className="num" dir="ltr">{fmt.kg(item.kg)}</span>
                </>
              );
              return scope === "admin" && pickup ? (
                <Link key={item.pickupId} href={`/admin/pickups/${pickup.id}`} className="flex items-center gap-3 p-4 hover:bg-fg/[0.02]">
                  {body}
                </Link>
              ) : (
                <div key={item.pickupId} className="flex items-center gap-3 p-4">
                  {body}
                </div>
              );
            })}
          </Card>
        </section>
      </div>
    </div>
  );
}
