"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Banknote, Inbox, Power, Scale } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { distanceKm } from "@/lib/data/areas";
import { useData, useMe, useRepo } from "@/lib/data/queries";
import { collectorState } from "@/lib/data/selectors";
import { pickupTotals } from "@/lib/domain/pickup";
import { eventAt } from "@/lib/domain/status";
import { errorMessage } from "@/lib/i18n/errors";
import { useT } from "@/lib/i18n/provider";
import { cn, dayKey } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, SectionTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/controls";
import { EmptyState, PageSkeleton } from "@/components/ui/states";
import { RequestCard, VerifiedOnly } from "@/components/collector/common";

const MAX_ACTIVE = 3;

function Requests() {
  const me = useMe();
  const repo = useRepo();
  const { t, fmt } = useT();
  const [busy, setBusy] = useState<string | null>(null);
  const data = useData((db) => {
    const s = collectorState(db, me.id);
    const today = dayKey(0);
    const collectedToday = s.mine.filter((p) => {
      const at = eventAt(p, "COLLECTED");
      return at !== undefined && dayKey(0, new Date(at)) === today;
    });
    const requests = db.pickups
      .filter((p) => p.status === "REQUESTED" && !p.declinedBy.includes(me.id))
      .sort((a, b) => distanceKm(me.area, a.address.area) - distanceKm(me.area, b.address.area));
    return {
      ...s,
      requests,
      users: db.users,
      rates: db.rates,
      todayKg: collectedToday.reduce((sum, p) => sum + pickupTotals(p.items).actualKg, 0),
      todayPaid: collectedToday.reduce((sum, p) => sum + pickupTotals(p.items).cashPkr, 0),
    };
  });
  if (!data || !data.profile) return <PageSkeleton />;
  const online = data.profile.online;
  const name = (id: string) => data.users.find((u) => u.id === id)?.name ?? "";
  const full = data.active.length >= MAX_ACTIVE;

  return (
    <div className="flex flex-col gap-6">
      {/* Online toggle */}
      <label
        className={cn(
          "flex cursor-pointer items-center gap-4 rounded-xl p-5 transition-colors duration-300",
          online ? "bg-spark text-on-spark" : "bg-panel text-on-panel",
        )}
      >
        <span className={cn("grid size-12 shrink-0 place-items-center rounded-full", online ? "bg-ink text-[var(--color-brand-spark)]" : "bg-on-panel/10")}>
          <Power className="size-6" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-xl font-semibold">{online ? t("collector.online") : t("collector.offline")}</span>
          <span className="block text-sm opacity-75">{online ? t("collector.onlineSub") : t("collector.offlineSub")}</span>
        </span>
        <Switch
          size="lg"
          checked={online}
          data-testid="online-toggle"
          aria-label={online ? t("collector.goOffline") : t("collector.goOnline")}
          className={online ? "data-[state=checked]:bg-ink [&>span]:data-[state=checked]:bg-[var(--color-brand-spark)]" : ""}
          onCheckedChange={async (v) => {
            await repo.account.setCollectorOnline(me.id, v);
            toast(v ? t("toast.online") : t("toast.offline"));
          }}
        />
      </label>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg border border-line bg-raised p-4">
          <Scale className="size-5 text-copper" aria-hidden />
          <div className="num mt-3 text-3xl" dir="ltr">{fmt.number(data.todayKg, 1)}</div>
          <div className="text-sm text-muted">{t("collector.todayKg")}</div>
        </div>
        <div className="rounded-lg border border-line bg-raised p-4">
          <Banknote className="size-5 text-copper" aria-hidden />
          <div className="num mt-3 text-3xl" dir="ltr">{fmt.number(data.todayPaid)}</div>
          <div className="text-sm text-muted">{t("collector.cashPaid")}</div>
        </div>
      </div>

      {(data.active.length > 0 || data.awaiting.length > 0) && (
        <Link href="/collector/active" className="flex items-center gap-4 rounded-xl bg-copper p-5 text-on-copper transition-transform active:scale-[0.99]">
          <span className="grid size-12 place-items-center rounded-full bg-ink/15">
            <Scale className="size-6" aria-hidden />
          </span>
          <span className="flex-1">
            <span className="block text-lg font-semibold">{t("collector.activeNow")}</span>
            <span className="block text-sm opacity-80">
              {[
                data.active.length > 0 && `${fmt.number(data.active.length)} ${t("status.ACCEPTED")}`,
                data.awaiting.length > 0 && `${fmt.number(data.awaiting.length)} ${t("collector.waitingTitle")}`,
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </span>
          <ArrowRight className="size-6 flip-rtl" aria-hidden />
        </Link>
      )}

      <section>
        <SectionTitle>
          {t("collector.nearbyTitle")} {online && <span className="num ms-1 rounded-full bg-copper px-2 py-0.5 text-on-copper">{data.requests.length}</span>}
        </SectionTitle>
        {!online ? (
          <Card>
            <EmptyState icon={Power} title={t("collector.offlineEmptyTitle")} body={t("collector.offlineEmptyBody")} />
          </Card>
        ) : data.requests.length === 0 ? (
          <Card>
            <EmptyState icon={Inbox} title={t("collector.nearbyEmptyTitle")} body={t("collector.nearbyEmptyBody")} />
          </Card>
        ) : (
          <div className="flex flex-col gap-3">
            <AnimatePresence initial={false}>
              {data.requests.map((p) => (
                <motion.div key={p.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.25 }}>
                  <RequestCard
                    pickup={p}
                    householdName={name(p.householdId)}
                    fromArea={me.area}
                    rates={data.rates}
                    actions={
                      <>
                        <Button
                          variant="ghost"
                          size="lg"
                          className="flex-1"
                          disabled={busy !== null}
                          onClick={async () => {
                            await repo.pickups.decline(p.id, me.id);
                            toast(t("toast.declined"));
                          }}
                        >
                          {t("collector.decline")}
                        </Button>
                        <Button
                          size="lg"
                          className="flex-[2]"
                          loading={busy === p.id}
                          disabled={busy !== null || full}
                          data-testid="accept-request"
                          onClick={async () => {
                            setBusy(p.id);
                            try {
                              await repo.pickups.accept(p.id, me.id);
                              toast.success(t("toast.accepted", { area: fmt.area(p.address.area) }));
                            } catch (e) {
                              toast.error(errorMessage(t, e));
                            } finally {
                              setBusy(null);
                            }
                          }}
                        >
                          {full ? t("collector.acceptLimit") : t("collector.accept")}
                        </Button>
                      </>
                    }
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </section>
    </div>
  );
}

export default function CollectorHome() {
  return (
    <VerifiedOnly>
      <Requests />
    </VerifiedOnly>
  );
}
