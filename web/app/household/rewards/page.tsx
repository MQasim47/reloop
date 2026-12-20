"use client";

import { Check, Copy, Gift, GraduationCap, Pill, Scissors, ShoppingBasket, Sparkles, Ticket, UtensilsCrossed, Gem, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useData, useMe, useRepo } from "@/lib/data/queries";
import { RepoError } from "@/lib/data/repository";
import { canRedeem, lifetimePointsEarned, pointsBalance } from "@/lib/domain/points";
import { LOOP_BONUS_POINTS, WELCOME_BONUS_POINTS } from "@/lib/domain/rates";
import type { Business, Coupon, Redemption } from "@/lib/domain/types";
import { useT } from "@/lib/i18n/provider";
import { cn, isPast } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardBody, PageHeader } from "@/components/ui/card";
import { CategoryIcon } from "@/components/ui/category";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/controls";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { EmptyState, PageSkeleton } from "@/components/ui/states";
import { Badge } from "@/components/ui/status-chip";

const KIND_ICON: Record<Business["kind"], LucideIcon> = {
  food: UtensilsCrossed,
  grocery: ShoppingBasket,
  pharmacy: Pill,
  services: Scissors,
  education: GraduationCap,
  retail: Gem,
};

function CodeBox({ code }: { code: string }) {
  const { t } = useT();
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard?.writeText(code).catch(() => {});
        setCopied(true);
        toast.success(t("toast.copied"));
        setTimeout(() => setCopied(false), 1500);
      }}
      className="flex w-full items-center justify-between gap-3 rounded-md border-2 border-dashed border-copper/60 bg-copper-soft px-4 py-3 text-copper-fg"
      aria-label={`${t("rewards.code")}: ${code}. ${t("common.copy")}`}
    >
      <span className="num text-2xl tracking-[0.15em]" dir="ltr" data-testid="voucher-code">{code}</span>
      {copied ? <Check className="size-5" /> : <Copy className="size-5" />}
    </button>
  );
}

export default function RewardsPage() {
  const me = useMe();
  const repo = useRepo();
  const { t, fmt, pick } = useT();
  const [confirm, setConfirm] = useState<Coupon | null>(null);
  const [unlocked, setUnlocked] = useState<Redemption | null>(null);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState("catalogue");

  const data = useData((db) => ({
    balance: pointsBalance(db.rewards, me.id),
    lifetime: lifetimePointsEarned(db.rewards, me.id),
    coupons: db.coupons,
    businesses: db.businesses,
    redemptions: db.redemptions.filter((r) => r.userId === me.id),
    tx: db.rewards.filter((r) => r.userId === me.id).sort((a, b) => Date.parse(b.at) - Date.parse(a.at)),
    pickups: db.pickups,
    rates: db.rates,
  }));
  if (!data) return <PageSkeleton />;
  const biz = (id: string) => data.businesses.find((b) => b.id === id);
  const couponOf = (id: string) => data.coupons.find((c) => c.id === id);
  const visible = data.coupons.filter((c) => c.active || c.stock > 0).sort((a, b) => Number(b.active) - Number(a.active) || a.costPoints - b.costPoints);

  return (
    <div>
      <PageHeader title={t("rewards.title")} />
      <div className="grid gap-4 lg:grid-cols-[1fr_1.3fr]">
        <Card tone="ink" className="grain relative overflow-hidden">
          <CardBody className="flex h-full flex-col justify-between gap-8">
            <span className="text-[13px] font-semibold text-on-panel-muted">{t("rewards.balance")}</span>
            <div>
              <div className="num text-7xl leading-none tracking-tight text-[var(--color-brand-spark)]" dir="ltr" data-testid="rewards-balance">
                {fmt.number(data.balance)}
              </div>
              <div className="mt-2 text-sm text-on-panel-muted">{t("rewards.lifetime", { points: fmt.points(data.lifetime) })}</div>
            </div>
          </CardBody>
          <Sparkles className="absolute end-6 top-6 size-6 text-[var(--color-brand-spark)]" aria-hidden />
        </Card>
        <Card>
          <CardBody>
            <h2 className="font-semibold">{t("rewards.howTitle")}</h2>
            <p className="mt-1 text-sm text-muted">{t("rewards.howBody")}</p>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {data.rates.map((r) => (
                <li key={r.category} className="flex items-center gap-3 rounded-md bg-surface px-3 py-2">
                  <CategoryIcon category={r.category} size="sm" />
                  <span className="num text-lg" dir="ltr">{r.pointsPerKg}</span>
                  <span className="text-xs text-muted">{t("rewards.perKgOf", { material: fmt.category(r.category) })}</span>
                </li>
              ))}
              <li className="flex items-center gap-3 rounded-md bg-spark px-3 py-2 text-on-spark">
                <Sparkles className="size-4" aria-hidden />
                <span className="num text-lg" dir="ltr">+{LOOP_BONUS_POINTS}</span>
                <span className="text-xs">{t("rewards.loopBonus")}</span>
              </li>
            </ul>
            <p className="mt-3 text-xs text-muted">
              +{WELCOME_BONUS_POINTS} {t("rewards.welcomeBonus")}
            </p>
          </CardBody>
        </Card>
      </div>

      <Tabs value={tab} onValueChange={setTab} className="mt-8">
        <TabsList>
          <TabsTrigger value="catalogue">{t("rewards.catalogue")}</TabsTrigger>
          <TabsTrigger value="mine">
            {t("rewards.myCoupons")} <span className="num rounded-full bg-surface px-1.5 text-xs">{data.redemptions.length}</span>
          </TabsTrigger>
          <TabsTrigger value="activity">{t("rewards.activity")}</TabsTrigger>
        </TabsList>

        <TabsContent value="catalogue" className="pt-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((c) => {
              const b = biz(c.businessId);
              const Icon = b ? KIND_ICON[b.kind] : Gift;
              const err = canRedeem(data.balance, c);
              return (
                <Card key={c.id} className={cn("flex flex-col", !c.active && "opacity-60")} data-testid="coupon-card">
                  <CardBody className="flex flex-1 flex-col gap-4">
                    <div className="flex items-start justify-between gap-3">
                      <span className="grid size-11 place-items-center rounded-md bg-copper-soft text-copper-fg">
                        <Icon className="size-5" aria-hidden />
                      </span>
                      <Badge tone={c.stock < 10 ? "warning" : "neutral"}>{c.stock > 0 ? t("rewards.left", { n: c.stock }) : t("errors.out_of_stock")}</Badge>
                    </div>
                    <div className="flex-1">
                      <div className="text-xs font-semibold text-muted">
                        {b?.name} · {b && t(`rewards.kinds.${b.kind}`)}
                      </div>
                      <h3 className="mt-1 font-display text-xl leading-snug">{pick(c.title)}</h3>
                      <p className="mt-1 text-sm text-muted">{pick(c.detail)}</p>
                    </div>
                    <div className="flex items-center justify-between gap-3 border-t border-dashed border-line-strong pt-4">
                      <span className="num text-2xl" dir="ltr">
                        {fmt.number(c.costPoints)} <span className="font-sans text-xs text-muted">{t("common.pts")}</span>
                      </span>
                      <Button size="sm" variant={err ? "soft" : "primary"} disabled={!!err} onClick={() => setConfirm(c)}>
                        {err === "insufficient_points" ? t("rewards.needMore", { points: fmt.number(c.costPoints - data.balance) }) : err ? t(`errors.${err}`) : t("rewards.redeem")}
                      </Button>
                    </div>
                  </CardBody>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="mine" className="pt-6">
          {data.redemptions.length === 0 ? (
            <Card>
              <EmptyState icon={Ticket} title={t("rewards.noCouponsTitle")} body={t("rewards.noCouponsBody")} />
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {data.redemptions.map((r) => {
                const c = couponOf(r.couponId);
                const expired = !r.usedAt && isPast(r.expiresAt);
                return (
                  <Card key={r.id} className={cn((r.usedAt || expired) && "opacity-70")}>
                    <CardBody className="flex flex-col gap-4">
                      <div>
                        <div className="text-xs font-semibold text-muted">{c && biz(c.businessId)?.name}</div>
                        <h3 className="mt-1 font-display text-xl">{c ? pick(c.title) : ""}</h3>
                      </div>
                      <CodeBox code={r.code} />
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <span className={cn(expired ? "text-danger" : "text-muted")}>
                          {r.usedAt ? t("rewards.used", { date: fmt.date(r.usedAt, "short") }) : expired ? t("rewards.expired") : t("rewards.expires", { date: fmt.date(r.expiresAt, "medium") })}
                        </span>
                        {!r.usedAt && !expired && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={async () => {
                              await repo.rewards.markUsed(r.id, me.id);
                              toast.success(t("toast.couponUsed"));
                            }}
                          >
                            {t("rewards.markUsed")}
                          </Button>
                        )}
                      </div>
                      {!r.usedAt && !expired && <p className="text-xs text-muted">{t("rewards.showAtCounter")}</p>}
                    </CardBody>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="activity" className="pt-6">
          <Card>
            {data.tx.length === 0 ? (
              <EmptyState icon={Sparkles} title={t("rewards.noActivityTitle")} body={t("rewards.noActivityBody")} />
            ) : (
              <ul className="divide-y divide-line px-5">
                {data.tx.map((tx) => {
                  const p = tx.pickupId ? data.pickups.find((x) => x.id === tx.pickupId) : undefined;
                  const red = tx.redemptionId ? data.redemptions.find((x) => x.id === tx.redemptionId) : undefined;
                  const c = red ? couponOf(red.couponId) : undefined;
                  return (
                    <li key={tx.id} className="flex items-center justify-between gap-4 py-3.5">
                      <div>
                        <p className="text-sm font-medium">
                          {tx.type === "earn"
                            ? t("rewards.tx.earn", { code: p?.code ?? "" })
                            : tx.type === "redeem"
                              ? t("rewards.tx.redeem", { title: c ? pick(c.title) : "" })
                              : t(`rewards.tx.${tx.type}`)}
                        </p>
                        <p className="text-xs text-muted">{fmt.date(tx.at, "dayTime")}</p>
                      </div>
                      <span className={cn("num text-lg", tx.points > 0 ? "text-success" : "text-fg")} dir="ltr">
                        {tx.points > 0 ? "+" : "−"}
                        {fmt.number(Math.abs(tx.points))}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        {confirm && (
          <DialogContent title={t("rewards.redeemTitle")} description={t("rewards.redeemBody", { points: fmt.number(confirm.costPoints), days: confirm.validDays })} closeLabel={t("common.close")}>
            <div className="rounded-md bg-surface p-4">
              <div className="text-xs font-semibold text-muted">{biz(confirm.businessId)?.name}</div>
              <div className="mt-1 font-display text-xl">{pick(confirm.title)}</div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setConfirm(null)}>
                {t("common.cancel")}
              </Button>
              <Button
                loading={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    const r = await repo.rewards.redeem(me.id, confirm.id);
                    setConfirm(null);
                    setUnlocked(r);
                    toast.success(t("toast.redeemed"));
                  } catch (e) {
                    toast.error(e instanceof RepoError ? t(`errors.${e.code}` as "errors.required") : String(e));
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                {t("rewards.redeemConfirm", { points: fmt.number(confirm.costPoints) })}
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>

      <Dialog open={!!unlocked} onOpenChange={(o) => !o && setUnlocked(null)}>
        {unlocked && (
          <DialogContent title={t("toast.redeemed")} description={t("rewards.showAtCounter")} closeLabel={t("common.close")}>
            <CodeBox code={unlocked.code} />
            <p className="mt-3 text-sm text-muted">{t("rewards.expires", { date: fmt.date(unlocked.expiresAt, "medium") })}</p>
            <DialogFooter>
              <Button
                variant="ink"
                onClick={() => {
                  setUnlocked(null);
                  setTab("mine");
                }}
              >
                {t("rewards.myCoupons")}
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
