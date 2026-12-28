"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, CircleAlert, Clock, Hourglass, PackageSearch, Scale, ShieldAlert, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useData, useMe, useRepo } from "@/lib/data/queries";
import { collectorProfile, pointsState, recyclersForPickup, userById } from "@/lib/data/selectors";
import { pickupTotals } from "@/lib/domain/pickup";
import { pointsBreakdown } from "@/lib/domain/points";
import { DISPUTE_REASONS, type DisputeReason } from "@/lib/domain/types";
import { errorMessage } from "@/lib/i18n/errors";
import { useT } from "@/lib/i18n/provider";
import { Button } from "@/components/ui/button";
import { Card, CardBody, SectionTitle } from "@/components/ui/card";
import { KeyValue } from "@/components/ui/data-display";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Field, Select, Textarea } from "@/components/ui/field";
import { LoopCenter, LoopTracker } from "@/components/ui/loop-tracker";
import { EmptyState, Notice, PageSkeleton } from "@/components/ui/states";
import { StatusChip } from "@/components/ui/status-chip";
import { CollectPointsButton } from "@/components/pickup/collect-points";
import { AddressLine, CollectorCard, ItemsTable, Timeline, useSlotLabel } from "@/components/pickup/parts";

export default function HouseholdPickupPage() {
  const { id } = useParams<{ id: string }>();
  const me = useMe();
  const repo = useRepo();
  const { t, fmt } = useT();
  const slotLabel = useSlotLabel();
  const [dialog, setDialog] = useState<"cancel" | "dispute" | null>(null);
  const [busy, setBusy] = useState(false);
  const [reason, setReason] = useState<DisputeReason>("weight_low");
  const [details, setDetails] = useState("");

  const data = useData((db) => {
    const pickup = db.pickups.find((p) => p.id === id && p.householdId === me.id);
    if (!pickup) return { pickup: null };
    return {
      pickup,
      collector: userById(db, pickup.collectorId),
      profile: collectorProfile(db, pickup.collectorId),
      recyclers: recyclersForPickup(db, pickup),
      batches: db.batches.filter((b) => pickup.batchIds.includes(b.id)),
      dispute: db.disputes.find((d) => d.id === pickup.disputeId),
      points: pointsState(db, pickup),
      breakdown: pointsBreakdown(pickup.items, db.rates),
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
            <Link href="/household/pickups">{t("nav.household.pickups")}</Link>
          </Button>
        }
      />
    );
  }
  const { pickup, collector, profile, recyclers, dispute, points, breakdown, batches } = data;
  const totals = pickupTotals(pickup.items);
  const canCancel = pickup.status === "REQUESTED" || pickup.status === "ACCEPTED";
  const collectorName = collector?.name ?? "";

  const act = async (fn: () => Promise<unknown>, msg: string) => {
    setBusy(true);
    try {
      await fn();
      toast.success(msg);
      setDialog(null);
    } catch (e) {
      toast.error(errorMessage(t, e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <Link href="/household/pickups" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-fg">
        <ArrowLeft className="size-4 flip-rtl" aria-hidden /> {t("nav.household.pickups")}
      </Link>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-medium tracking-tight sm:text-4xl">
            {t("pickup.title", { code: "" })}
            <span className="num" dir="ltr">{pickup.code}</span>
          </h1>
          <p className="mt-1 text-sm text-muted">{t("pickup.booked", { date: fmt.date(pickup.createdAt, "dayTime") })}</p>
        </div>
        <StatusChip status={pickup.status} className="h-8 px-3 text-sm" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <div className="flex flex-col gap-6">
          <Card className="grain overflow-hidden">
            <CardBody className="flex flex-col items-center gap-2 py-8">
              <LoopTracker pickup={pickup} size="lg">
                <LoopCenter
                  pickup={pickup}
                  primary={<span dir="ltr">{totals.weighed ? fmt.kg(totals.actualKg) : `~${fmt.kg(totals.estimatedKg)}`}</span>}
                  secondary={totals.cashPkr > 0 ? fmt.pkr(totals.cashPkr) : t(`status.${pickup.status}`)}
                />
              </LoopTracker>
              <p className="mt-2 max-w-sm text-center text-sm text-muted" data-testid="status-help">
                {t(`statusHelp.${pickup.status}`, { collector: collectorName })}
              </p>
            </CardBody>
          </Card>

          {/* Weight confirmation */}
          {pickup.status === "COLLECTED" && (
            <Card tone="ink" className="overflow-hidden" data-testid="confirm-panel">
              <CardBody className="flex flex-col gap-5">
                <div className="flex items-start gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[var(--color-brand-copper)] text-ink">
                    <Scale className="size-5" aria-hidden />
                  </span>
                  <div>
                    <h2 className="font-display text-2xl">{t("pickup.confirmTitle")}</h2>
                    <p className="mt-1 text-sm text-on-panel-muted">{t("pickup.confirmBody", { collector: collectorName })}</p>
                  </div>
                </div>
                <div className="rounded-md bg-on-panel/[0.06] p-4 text-center">
                  <div className="num text-5xl" dir="ltr">{fmt.kg(totals.actualKg)}</div>
                  <div className="mt-1 text-sm font-semibold text-[var(--color-brand-spark)]">{t("pickup.confirmCash", { amount: fmt.pkr(totals.cashPkr) })}</div>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button
                    size="lg"
                    variant="spark"
                    className="flex-1"
                    loading={busy}
                    data-testid="confirm-weight"
                    onClick={() => act(() => repo.pickups.confirm(pickup.id, me.id), t("toast.confirmed"))}
                  >
                    {t("pickup.confirmButton")}
                  </Button>
                  <Button size="lg" variant="panel" onClick={() => setDialog("dispute")}>
                    <ShieldAlert /> {t("pickup.disputeButton")}
                  </Button>
                </div>
              </CardBody>
            </Card>
          )}

          {pickup.status === "DISPUTED" && dispute && (
            <Notice tone="danger" icon={CircleAlert} title={t("pickup.disputeOpen")}>
              {t("pickup.disputeOpenBody", { reason: t(`pickup.reasons.${dispute.reason}`) })}
              {dispute.details && <span className="mt-1 block italic">“{dispute.details}”</span>}
            </Notice>
          )}
          {dispute?.status === "resolved" && (
            <Notice tone="success" title={t("pickup.disputeResolved")}>
              {dispute.resolution?.note}
            </Notice>
          )}

          {pickup.status === "IN_BATCH" && batches.length > 0 && (
            <Notice tone="info" icon={Hourglass}>
              {batches.map((b) => (
                <span key={b.id} className="block">
                  {t("pickup.inBatchBody", { material: fmt.category(b.category), code: b.code, recycler: recyclers.find((r) => r.id === b.recyclerId)?.name ?? "" })}
                </span>
              ))}
            </Notice>
          )}

          {(pickup.status === "DELIVERED" || pickup.status === "REWARDED") && (
            <Card className="overflow-hidden border-0 bg-spark text-on-spark" data-testid="loop-closed">
              <CardBody className="flex flex-col gap-4">
                <div>
                  <h2 className="font-display text-2xl">{t("pickup.loopClosedTitle")}</h2>
                  <p className="mt-1 text-sm opacity-80">{t("pickup.loopClosedBody", { recycler: recyclers.map((r) => r.name).join(", ") })}</p>
                </div>
                {pickup.status === "DELIVERED" &&
                  (points.held ? (
                    <div className="flex items-start gap-3 rounded-md bg-ink/10 p-3 text-sm">
                      <Clock className="mt-0.5 size-4 shrink-0" aria-hidden />
                      <span>
                        <strong className="block">{t("pickup.pointsHeldTitle")}</strong>
                        {t("pickup.pointsHeldBody")}
                      </span>
                    </div>
                  ) : (
                    <CollectPointsButton pickup={pickup} points={points.points} householdId={me.id} className="bg-ink text-bone hover:brightness-110" />
                  ))}
                {pickup.status === "REWARDED" && (
                  <p className="num text-3xl" dir="ltr" data-testid="points-awarded">
                    +{fmt.number(points.points)} <span className="font-sans text-base">{t("common.points")}</span>
                  </p>
                )}
                <details className="text-sm">
                  <summary className="cursor-pointer font-semibold">{t("pickup.pointsBreakdown")}</summary>
                  <ul className="mt-2 flex flex-col gap-1">
                    {breakdown.lines.map((l) => (
                      <li key={l.category} className="flex justify-between">
                        <span>
                          {fmt.category(l.category)} · {fmt.kg(l.kg)} × {l.perKg}
                        </span>
                        <span className="num">{fmt.number(Math.floor(l.points))}</span>
                      </li>
                    ))}
                    <li className="flex justify-between">
                      <span>{t("pickup.loopBonus")}</span>
                      <span className="num">{breakdown.bonus}</span>
                    </li>
                  </ul>
                </details>
              </CardBody>
            </Card>
          )}

          <Card>
            <CardBody>
              <SectionTitle>{t("pickup.timeline")}</SectionTitle>
              <Timeline pickup={pickup} />
            </CardBody>
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <Card>
            <CardBody>
              <SectionTitle>{t("pickup.yourCollector")}</SectionTitle>
              {collector ? (
                <CollectorCard user={collector} collector={profile} />
              ) : (
                <div className="flex items-center gap-3">
                  <span className="grid size-12 place-items-center rounded-full border-2 border-dashed border-line-strong">
                    <Hourglass className="size-5 text-muted" aria-hidden />
                  </span>
                  <div>
                    <p className="font-semibold">{t("pickup.noCollectorYet")}</p>
                    <p className="text-sm text-muted">{t("pickup.noCollectorBody", { area: fmt.area(pickup.address.area) })}</p>
                  </div>
                </div>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <SectionTitle>{t("pickup.items")}</SectionTitle>
              <ItemsTable pickup={pickup} />
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <dl className="divide-y divide-line">
                <KeyValue label={t("pickup.slot")}>{slotLabel(pickup.slot)}</KeyValue>
                <KeyValue label={t("pickup.address")}>
                  <AddressLine pickup={pickup} className="text-start" />
                </KeyValue>
                {pickup.notes && <KeyValue label={t("pickup.notes")}>“{pickup.notes}”</KeyValue>}
              </dl>
              {pickup.photo && (
                // eslint-disable-next-line @next/next/no-img-element -- local data URL or short-lived signed URL
                <img src={pickup.photo} alt={t("pickup.photoAlt")} className="mt-4 max-h-56 rounded-md object-cover" />
              )}
              {pickup.scalePhoto && (
                <figure className="mt-4">
                  {/* eslint-disable-next-line @next/next/no-img-element -- local data URL or short-lived signed URL */}
                  <img src={pickup.scalePhoto} alt={t("live.scalePhotoAlt")} className="max-h-56 rounded-md object-cover" />
                  <figcaption className="mt-1 text-xs text-muted">{t("live.scalePhoto")}</figcaption>
                </figure>
              )}
            </CardBody>
          </Card>

          {canCancel && (
            <Button variant="danger-outline" onClick={() => setDialog("cancel")} className="self-start">
              <X /> {t("pickup.cancel")}
            </Button>
          )}
        </div>
      </div>

      <Dialog open={dialog === "cancel"} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent title={t("pickup.cancelTitle")} description={t("pickup.cancelBody")} closeLabel={t("common.close")}>
          <DialogFooter className="mt-2">
            <Button variant="ghost" onClick={() => setDialog(null)}>
              {t("pickup.cancelKeep")}
            </Button>
            <Button variant="danger" loading={busy} onClick={() => act(() => repo.pickups.cancel(pickup.id, { id: me.id, role: "household" }), t("toast.cancelled"))}>
              {t("pickup.cancelConfirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === "dispute"} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent title={t("pickup.disputeTitle")} description={t("pickup.disputeBody", { collector: collectorName })} closeLabel={t("common.close")}>
          <div className="flex flex-col gap-4">
            <Field label={t("pickup.disputeReason")}>
              {(p) => (
                <Select {...p} value={reason} onChange={(e) => setReason(e.target.value as DisputeReason)} data-testid="dispute-reason">
                  {DISPUTE_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {t(`pickup.reasons.${r}`)}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label={t("pickup.disputeDetails")} optional optionalLabel={t("common.optional")}>
              {(p) => <Textarea {...p} value={details} onChange={(e) => setDetails(e.target.value.slice(0, 500))} placeholder={t("pickup.disputeDetailsPlaceholder")} />}
            </Field>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDialog(null)}>
              {t("common.cancel")}
            </Button>
            <Button variant="danger" loading={busy} onClick={() => act(() => repo.pickups.dispute(pickup.id, me.id, reason, details.trim()), t("toast.disputed"))}>
              {t("pickup.disputeSubmit")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
