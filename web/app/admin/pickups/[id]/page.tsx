"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, PackageSearch, Phone } from "lucide-react";
import { useData } from "@/lib/data/queries";
import { collectorProfile, pointsState, userById } from "@/lib/data/selectors";
import { pickupTotals } from "@/lib/domain/pickup";
import { useT } from "@/lib/i18n/provider";
import { Button } from "@/components/ui/button";
import { Card, CardBody, SectionTitle } from "@/components/ui/card";
import { Avatar, KeyValue } from "@/components/ui/data-display";
import { LoopTracker } from "@/components/ui/loop-tracker";
import { EmptyState, Notice, PageSkeleton } from "@/components/ui/states";
import { BatchChip, StatusChip } from "@/components/ui/status-chip";
import { AddressLine, CollectorCard, ItemsTable, Timeline, useSlotLabel } from "@/components/pickup/parts";

export default function AdminPickupDetail() {
  const { id } = useParams<{ id: string }>();
  const { t, fmt } = useT();
  const slot = useSlotLabel();
  const data = useData((db) => {
    const pickup = db.pickups.find((p) => p.id === id);
    if (!pickup) return { pickup: null };
    return {
      pickup,
      household: userById(db, pickup.householdId),
      collector: userById(db, pickup.collectorId),
      profile: collectorProfile(db, pickup.collectorId),
      batches: db.batches.filter((b) => pickup.batchIds.includes(b.id)),
      recyclers: db.recyclers,
      dispute: db.disputes.find((d) => d.id === pickup.disputeId),
      points: pointsState(db, pickup),
    };
  });
  if (!data) return <PageSkeleton />;
  if (!data.pickup) {
    return (
      <EmptyState
        icon={PackageSearch}
        title={t("states.pickupNotFound")}
        body={t("states.pickupNotFoundBody")}
        action={
          <Button asChild variant="outline">
            <Link href="/admin/pickups">{t("nav.admin.pickups")}</Link>
          </Button>
        }
      />
    );
  }
  const { pickup, household, collector, profile, batches, dispute } = data;
  const totals = pickupTotals(pickup.items);

  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/pickups" className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-muted hover:text-fg">
        <ArrowLeft className="size-4 flip-rtl" aria-hidden />
        {t("nav.admin.pickups")}
      </Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-[28px] sm:text-[34px]">
          {t("common.pickup")}{" "}
          <span className="num" dir="ltr">
            {pickup.code}
          </span>
        </h1>
        <StatusChip status={pickup.status} />
      </div>

      {dispute?.status === "open" && (
        <Notice
          tone="danger"
          title={t(`pickup.reasons.${dispute.reason}`)}
          action={
            <Button asChild size="sm" variant="danger">
              <Link href="/admin/disputes">{t("common.resolve")}</Link>
            </Button>
          }
        >
          {dispute.details}
        </Notice>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className="flex flex-col gap-6">
          <Card>
            <CardBody className="flex justify-center py-8">
              <LoopTracker pickup={pickup} size="md" />
            </CardBody>
          </Card>
          <Card>
            <CardBody>
              <SectionTitle>{t("common.details")}</SectionTitle>
              <div className="flex flex-col gap-3">
                <KeyValue label={t("common.when")}>{slot(pickup.slot)}</KeyValue>
                <KeyValue label={t("common.where")}>
                  <AddressLine pickup={pickup} />
                </KeyValue>
                <KeyValue label={t("common.total")}>
                  <span className="num" dir="ltr">
                    {totals.weighed ? `${fmt.kg(totals.actualKg)} · ${fmt.pkr(totals.cashPkr)}` : `~${fmt.kg(totals.estimatedKg)}`}
                  </span>
                </KeyValue>
                {pickup.pointsAwarded !== undefined && (
                  <KeyValue label={t("common.points")}>
                    <span className="num">{fmt.points(pickup.pointsAwarded)}</span>
                  </KeyValue>
                )}
                {pickup.notes && <KeyValue label={t("common.note")}>{pickup.notes}</KeyValue>}
              </div>
              {(pickup.photo || pickup.scalePhoto) && (
                <div className="mt-4 flex flex-wrap gap-3">
                  {pickup.photo && (
                    // eslint-disable-next-line @next/next/no-img-element -- local data URL or short-lived signed URL
                    <img src={pickup.photo} alt={t("pickup.photoAlt")} className="max-h-40 rounded-md object-cover" />
                  )}
                  {pickup.scalePhoto && (
                    <figure>
                      {/* eslint-disable-next-line @next/next/no-img-element -- local data URL or short-lived signed URL */}
                      <img src={pickup.scalePhoto} alt={t("live.scalePhotoAlt")} className="max-h-40 rounded-md object-cover" />
                      <figcaption className="mt-1 text-xs text-muted">{t("live.scalePhoto")}</figcaption>
                    </figure>
                  )}
                </div>
              )}
            </CardBody>
          </Card>
          <Card>
            <CardBody className="flex flex-col gap-5">
              {household && (
                <div className="flex items-center gap-3.5">
                  <Avatar name={household.name} className="size-12 text-base" />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold">{household.name}</div>
                    <div className="text-[13px] text-muted">{t("common.household")}</div>
                  </div>
                  <Button asChild variant="soft" size="icon" aria-label={`${t("common.call")} ${household.name}`}>
                    <a href={`tel:${household.phone.replace(/\s/g, "")}`}>
                      <Phone className="size-4" aria-hidden />
                    </a>
                  </Button>
                </div>
              )}
              {collector && <CollectorCard user={collector} collector={profile} />}
            </CardBody>
          </Card>
        </div>
        <div className="flex flex-col gap-6">
          <Card>
            <CardBody>
              <SectionTitle>{t("common.materials")}</SectionTitle>
              <ItemsTable pickup={pickup} />
            </CardBody>
          </Card>
          {batches.length > 0 && (
            <Card className="divide-y divide-line overflow-hidden">
              {batches.map((b) => (
                <Link key={b.id} href={`/admin/batches/${b.id}`} className="flex items-center gap-3 p-4 text-sm hover:bg-fg/[0.02]">
                  <span className="font-semibold">{t("common.batch")}</span>
                  <span className="num" dir="ltr">
                    {b.code}
                  </span>
                  <BatchChip status={b.status} />
                  <span className="ms-auto text-muted">{data.recyclers.find((r) => r.id === b.recyclerId)?.name}</span>
                </Link>
              ))}
            </Card>
          )}
          <Card>
            <CardBody>
              <SectionTitle>{t("pickup.timeline")}</SectionTitle>
              <Timeline pickup={pickup} />
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
