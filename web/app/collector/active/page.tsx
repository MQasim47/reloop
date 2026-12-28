"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Camera, Clock, Navigation, Phone, Plus, Scale, X } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { AREAS, type AreaName } from "@/lib/data/areas";
import { useData, useMe, useRepo } from "@/lib/data/queries";
import { collectorState } from "@/lib/data/selectors";
import { pickupTotals, roundKg } from "@/lib/domain/pickup";
import { rateFor } from "@/lib/domain/rates";
import { CATEGORY_IDS, type CategoryId, type CategoryRate, type Pickup, type User } from "@/lib/domain/types";
import { errorMessage } from "@/lib/i18n/errors";
import { useT } from "@/lib/i18n/provider";
import { cn, fileToThumbnail } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardBody, PageHeader, SectionTitle } from "@/components/ui/card";
import { CategoryIcon } from "@/components/ui/category";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { NumberPad } from "@/components/ui/numpad";
import { EmptyState, PageSkeleton } from "@/components/ui/states";
import { StatusChip } from "@/components/ui/status-chip";
import { AddressLine, useSlotLabel } from "@/components/pickup/parts";
import { VerifiedOnly } from "@/components/collector/common";

interface Row {
  category: CategoryId;
  kg: number;
  rate: string;
}

function mapsUrl(area: string) {
  const a = AREAS[area as AreaName];
  return a ? `https://www.google.com/maps/dir/?api=1&destination=${a.lat},${a.lng}` : undefined;
}

function WeighCard({ pickup, household, rates }: { pickup: Pickup; household?: User; rates: CategoryRate[] }) {
  const me = useMe();
  const repo = useRepo();
  const { t, fmt } = useT();
  const slot = useSlotLabel();
  const [rows, setRows] = useState<Row[]>(() =>
    pickup.items.map((i) => ({ category: i.category, kg: 0, rate: String(rateFor(rates, i.category).householdRatePkr) })),
  );
  const [editing, setEditing] = useState<CategoryId | null>(null);
  const [pad, setPad] = useState("");
  const [saving, setSaving] = useState(false);
  const [releasing, setReleasing] = useState(false);
  const [releaseOpen, setReleaseOpen] = useState(false);
  const [scalePhoto, setScalePhoto] = useState<string | undefined>();
  const scaleRef = useRef<HTMLInputElement>(null);

  const missing = CATEGORY_IDS.filter((c) => !rows.some((r) => r.category === c));
  const totals = useMemo(() => {
    const t = pickupTotals(rows.map((r) => ({ category: r.category, estimatedKg: 0, actualKg: r.kg, ratePkr: Number(r.rate) || 0 })));
    return { kg: t.actualKg, cash: t.cashPkr };
  }, [rows]);
  const allWeighed = rows.length > 0 && rows.every((r) => r.kg > 0 && Number(r.rate) > 0);

  const open = (c: CategoryId) => {
    const r = rows.find((x) => x.category === c);
    setPad(r && r.kg > 0 ? String(r.kg) : "");
    setEditing(c);
  };
  const padKg = Number(pad) || 0;
  const directions = mapsUrl(pickup.address.area);

  return (
    <Card className="overflow-hidden" data-testid="weigh-card" data-code={pickup.code}>
      {/* Where */}
      <div className="bg-panel p-5 text-on-panel">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm text-on-panel-muted">
              <span className="num" dir="ltr">{pickup.code}</span> · {slot(pickup.slot)}
            </p>
            <h2 className="mt-1 font-display text-2xl">{household?.name}</h2>
            <AddressLine pickup={pickup} className="mt-1 text-on-panel-muted" />
          </div>
          <StatusChip status={pickup.status} />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          {household && (
            <Button asChild variant="panel" size="lg">
              <a href={`tel:${household.phone.replace(/\s/g, "")}`}>
                <Phone className="size-5" aria-hidden />
                {t("common.call")}
              </a>
            </Button>
          )}
          {directions && (
            <Button asChild variant="panel" size="lg">
              <a href={directions} target="_blank" rel="noreferrer">
                <Navigation className="size-5" aria-hidden />
                {t("collector.goToAddress")}
              </a>
            </Button>
          )}
        </div>
        {pickup.notes && <p className="mt-4 rounded-md bg-on-panel/10 px-3 py-2 text-sm">“{pickup.notes}”</p>}
      </div>

      {/* Weigh */}
      <CardBody>
        <h3 className="font-display text-xl">{t("collector.weighTitle")}</h3>
        <p className="mt-1 text-sm text-muted">{t("collector.weighBody")}</p>
        <ul className="mt-4 flex flex-col gap-3">
          <AnimatePresence initial={false}>
            {rows.map((r) => {
              const est = pickup.items.find((i) => i.category === r.category)?.estimatedKg;
              return (
                <motion.li
                  key={r.category}
                  layout
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className={cn("rounded-lg border", r.kg > 0 ? "border-line bg-raised" : "border-dashed border-line-strong bg-surface/50")}>
                    <button
                      type="button"
                      onClick={() => open(r.category)}
                      data-testid={`weigh-${r.category}`}
                      className="flex min-h-18 w-full items-center gap-3 rounded-t-lg px-3 py-2 text-start transition-colors hover:bg-fg/[0.03]"
                    >
                      <CategoryIcon category={r.category} />
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold">{fmt.category(r.category)}</span>
                        <span className="block text-xs text-muted">
                          {r.kg > 0 ? t("common.edit") : est ? `${t("common.estimate")} ${fmt.kg(est)}` : t("collector.tapToWeigh")}
                        </span>
                      </span>
                      <span className={cn("num shrink-0 text-[32px] leading-none", r.kg > 0 ? "text-fg" : "text-subtle")} dir="ltr">
                        {r.kg > 0 ? fmt.number(r.kg, 1) : "0.0"}
                        <span className="ms-1 text-sm text-muted">{t("common.kg")}</span>
                      </span>
                    </button>
                    <div className="flex items-center gap-2 border-t border-line px-3 py-1.5">
                      <label className="flex flex-1 items-center gap-2 text-sm text-muted">
                        {t("collector.rateLabel")}
                        <input
                          inputMode="decimal"
                          value={r.rate}
                          dir="ltr"
                          aria-label={`${fmt.category(r.category)} ${t("collector.rateLabel")}`}
                          onChange={(e) => {
                            const v = e.target.value.replace(/[^\d.]/g, "").slice(0, 6);
                            setRows((rs) => rs.map((x) => (x.category === r.category ? { ...x, rate: v } : x)));
                          }}
                          className="num h-10 w-20 rounded-md border border-field bg-bg px-2 text-lg text-fg outline-none focus-visible:ring-2 focus-visible:ring-copper"
                        />
                      </label>
                      {rows.length > 1 && (
                        <button
                          type="button"
                          aria-label={`${t("common.remove")} ${fmt.category(r.category)}`}
                          onClick={() => setRows((rs) => rs.filter((x) => x.category !== r.category))}
                          className="grid size-10 shrink-0 place-items-center rounded-md text-muted hover:bg-fg/5 hover:text-danger"
                        >
                          <X className="size-4" aria-hidden />
                        </button>
                      )}
                    </div>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>

        {missing.length > 0 && (
          <div className="mt-4">
            <p className="text-xs font-semibold text-muted">{t("collector.addMaterial")}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {missing.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    setRows((rs) => [...rs, { category: c, kg: 0, rate: String(rateFor(rates, c).householdRatePkr) }]);
                    open(c);
                  }}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line-strong ps-2 pe-3.5 text-sm font-medium hover:bg-fg/5"
                >
                  <Plus className="size-4" aria-hidden />
                  {fmt.category(c)}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Totals */}
        <div className="mt-6 grid grid-cols-2 gap-3 rounded-lg bg-surface p-4">
          <div>
            <div className="text-xs text-muted">{t("collector.totalKg")}</div>
            <div className="num text-3xl" dir="ltr" data-testid="total-kg">
              {fmt.kg(totals.kg)}
            </div>
          </div>
          <div className="text-end">
            <div className="text-xs text-muted">{t("collector.cashToPay")}</div>
            <div className="num text-3xl text-success" data-testid="total-cash">
              {fmt.pkr(totals.cash)}
            </div>
          </div>
        </div>

        {/* Optional photo of the scale reading: evidence if the weight is questioned later. */}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <input
            ref={scaleRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              if (f.size > 8 * 1024 * 1024) return void toast.error(t("errors.photoTooBig"));
              setScalePhoto(await fileToThumbnail(f, 1024));
            }}
          />
          {scalePhoto ? (
            <div className="relative w-fit">
              {/* eslint-disable-next-line @next/next/no-img-element -- local data URL */}
              <img src={scalePhoto} alt={t("live.scalePhotoAlt")} className="h-20 rounded-md object-cover" />
              <button type="button" onClick={() => setScalePhoto(undefined)} className="absolute -end-2 -top-2 grid size-7 place-items-center rounded-full bg-ink text-bone" aria-label={t("common.remove")}>
                <X className="size-4" />
              </button>
            </div>
          ) : (
            <Button type="button" variant="outline" size="sm" onClick={() => scaleRef.current?.click()}>
              <Camera /> {t("live.addScalePhoto")}
            </Button>
          )}
          <p className="text-xs text-muted">{t("live.scalePhotoHint")}</p>
        </div>

        <Button
          size="xl"
          className="mt-4 w-full"
          disabled={!allWeighed}
          loading={saving}
          data-testid="save-weights"
          onClick={async () => {
            setSaving(true);
            try {
              await repo.pickups.recordWeights(
                pickup.id,
                me.id,
                rows.map((r) => ({ category: r.category, actualKg: r.kg, ratePkr: Number(r.rate) })),
                scalePhoto,
              );
              toast.success(t("toast.weighed"));
            } catch (e) {
              toast.error(errorMessage(t, e));
              setSaving(false);
            }
          }}
        >
          <Scale className="size-5" aria-hidden />
          {t("collector.saveWeights")}
        </Button>
        {!allWeighed && <p className="mt-2 text-center text-xs text-muted">{t("collector.weighAll")}</p>}

        <button type="button" onClick={() => setReleaseOpen(true)} className="mx-auto mt-4 block text-sm font-medium text-muted underline-offset-4 hover:text-danger hover:underline">
          {t("collector.cancelPickup")}
        </button>
      </CardBody>

      {/* Number pad */}
      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        {editing && (
          <DialogContent title={t("collector.numpadTitle", { material: fmt.category(editing) })} closeLabel={t("common.close")} className="sm:max-w-sm">
            <div className="flex flex-col gap-4 p-5">
              <div className="flex items-baseline justify-center gap-2 rounded-lg bg-surface py-5" dir="ltr" aria-live="polite">
                <span className="num text-[56px] leading-none" data-testid="numpad-display">
                  {pad || "0"}
                </span>
                <span className="text-xl text-muted">{t("common.kg")}</span>
              </div>
              <NumberPad value={pad} onChange={setPad} />
              <div className="grid grid-cols-[auto_1fr] gap-2">
                <Button variant="ghost" size="xl" onClick={() => setPad("")}>
                  {t("collector.numpadClear")}
                </Button>
                <Button
                  size="xl"
                  disabled={padKg < 0.1}
                  data-testid="numpad-set"
                  onClick={() => {
                    setRows((rs) => rs.map((x) => (x.category === editing ? { ...x, kg: roundKg(padKg) } : x)));
                    setEditing(null);
                  }}
                >
                  {t("collector.numpadSet", { kg: fmt.number(padKg, 1) })}
                </Button>
              </div>
            </div>
          </DialogContent>
        )}
      </Dialog>

      <Dialog open={releaseOpen} onOpenChange={setReleaseOpen}>
        <DialogContent title={t("collector.cancelPickupTitle")} description={t("collector.cancelPickupBody")} closeLabel={t("common.close")}>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setReleaseOpen(false)}>
              {t("common.back")}
            </Button>
            <Button
              variant="danger"
              loading={releasing}
              onClick={async () => {
                setReleasing(true);
                try {
                  await repo.pickups.cancel(pickup.id, { id: me.id, role: "collector" }, "collector_released");
                  toast(t("toast.cancelled"));
                } catch (e) {
                  toast.error(errorMessage(t, e));
                } finally {
                  setReleasing(false);
                  setReleaseOpen(false);
                }
              }}
            >
              {t("collector.cancelPickup")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function WaitingCard({ pickup, household }: { pickup: Pickup; household?: User }) {
  const { t, fmt } = useT();
  const totals = pickupTotals(pickup.items);
  const disputed = pickup.status === "DISPUTED";
  return (
    <Card data-testid="waiting-card" data-code={pickup.code}>
      <CardBody className="flex flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="num text-sm text-muted" dir="ltr">
              {pickup.code}
            </p>
            <h3 className="font-display text-xl">{household?.name}</h3>
            <p className="text-sm text-muted">{fmt.area(pickup.address.area)}</p>
          </div>
          <StatusChip status={pickup.status} />
        </div>
        <div className="flex flex-wrap gap-2">
          {pickup.items
            .filter((i) => (i.actualKg ?? 0) > 0)
            .map((i) => (
              <span key={i.category} className="inline-flex items-center gap-1.5 rounded-full bg-surface py-1 ps-1 pe-3 text-sm">
                <CategoryIcon category={i.category} size="sm" className="size-6 rounded-full" />
                <span dir="ltr" className="num">
                  {fmt.kg(i.actualKg ?? 0)}
                </span>
              </span>
            ))}
        </div>
        {disputed && (
          <div className="flex items-start gap-3 rounded-md bg-danger-soft p-3 text-sm text-danger">
            <Clock className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>{t("collector.disputedBody")}</span>
          </div>
        )}
        {!disputed && (
          <div className="flex items-start gap-3 rounded-md bg-warning-soft p-3 text-sm text-warning">
            <Clock className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>{t("collector.waitingBody", { name: household?.name ?? "", amount: fmt.pkr(totals.cashPkr) })}</span>
          </div>
        )}
      </CardBody>
    </Card>
  );
}

function Active() {
  const me = useMe();
  const { t } = useT();
  const data = useData((db) => ({ ...collectorState(db, me.id), users: db.users, rates: db.rates }));
  if (!data) return <PageSkeleton />;
  const user = (id: string) => data.users.find((u) => u.id === id);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t("nav.collector.active")} />
      {data.active.length === 0 && data.awaiting.length === 0 && (
        <Card>
          <EmptyState
            icon={Scale}
            title={t("collector.noActiveTitle")}
            body={t("collector.noActiveBody")}
            action={
              <Button asChild>
                <Link href="/collector">{t("nav.collector.requests")}</Link>
              </Button>
            }
          />
        </Card>
      )}
      {data.active.map((p) => (
        <WeighCard key={p.id} pickup={p} household={user(p.householdId)} rates={data.rates} />
      ))}
      {data.awaiting.length > 0 && (
        <section>
          <SectionTitle>{t("collector.waitingTitle")}</SectionTitle>
          <div className="flex flex-col gap-3">
            {data.awaiting.map((p) => (
              <WaitingCard key={p.id} pickup={p} household={user(p.householdId)} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function CollectorActivePage() {
  return (
    <VerifiedOnly>
      <Active />
    </VerifiedOnly>
  );
}
