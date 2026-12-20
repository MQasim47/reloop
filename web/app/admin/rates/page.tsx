"use client";

import { useState } from "react";
import { toast } from "sonner";
import { PRODUCT } from "@/lib/config";
import { useData, useRepo } from "@/lib/data/queries";
import { validateRate } from "@/lib/domain/rates";
import { CATEGORY_IDS, type CategoryRate } from "@/lib/domain/types";
import { errorMessage } from "@/lib/i18n/errors";
import type { TKey } from "@/lib/i18n/core";
import { useT } from "@/lib/i18n/provider";
import { Button } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/card";
import { CategoryIcon } from "@/components/ui/category";
import { Input } from "@/components/ui/field";
import { PageSkeleton } from "@/components/ui/states";

function RateRow({ rate }: { rate: CategoryRate }) {
  const repo = useRepo();
  const { t, fmt } = useT();
  const [h, setH] = useState(String(rate.householdRatePkr));
  const [p, setP] = useState(String(rate.partnerRatePkr));
  const [pts, setPts] = useState(String(rate.pointsPerKg));
  const [busy, setBusy] = useState(false);
  const patch = { householdRatePkr: Number(h), partnerRatePkr: Number(p), pointsPerKg: Number(pts) };
  const err = validateRate(patch);
  const dirty = patch.householdRatePkr !== rate.householdRatePkr || patch.partnerRatePkr !== rate.partnerRatePkr || patch.pointsPerKg !== rate.pointsPerKg;
  const margin = patch.partnerRatePkr - patch.householdRatePkr;
  const num = (v: string) => v.replace(/[^\d.]/g, "").slice(0, 6);

  const cell = (label: string, value: string, set: (v: string) => void, testId: string) => (
    <label className="flex flex-col gap-1">
      <span className="text-xs text-muted lg:sr-only">{label}</span>
      <Input inputMode="decimal" value={value} dir="ltr" onChange={(e) => set(num(e.target.value))} aria-label={`${fmt.category(rate.category)} ${label}`} className="num h-10 text-end" data-testid={testId} />
    </label>
  );

  return (
    <div className="grid grid-cols-2 items-center gap-3 p-4 sm:grid-cols-3 lg:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))_minmax(0,0.8fr)_auto]" data-testid={`rate-${rate.category}`}>
      <div className="col-span-2 flex items-center gap-3 sm:col-span-3 lg:col-span-1">
        <CategoryIcon category={rate.category} />
        <div>
          <div className="font-semibold">{fmt.category(rate.category)}</div>
          <div className="text-xs text-muted">{t("admin.updated", { date: fmt.date(rate.updatedAt, "medium") })}</div>
        </div>
      </div>
      {cell(t("admin.householdRate"), h, setH, `rate-${rate.category}-household`)}
      {cell(t("admin.partnerRate"), p, setP, `rate-${rate.category}-partner`)}
      {cell(t("admin.pointsPerKg"), pts, setPts, `rate-${rate.category}-points`)}
      <div className="text-end">
        <span className="text-xs text-muted lg:sr-only">{t("admin.margin")} </span>
        <span className={margin < 0 ? "num text-danger" : "num text-success"} dir="ltr">
          {fmt.number(margin)}
        </span>
      </div>
      <div className="col-span-2 flex flex-col items-end gap-1 sm:col-span-3 lg:col-span-1">
        <Button
          size="sm"
          disabled={!dirty || !!err}
          loading={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await repo.admin.updateRate(rate.category, patch);
              toast.success(t("toast.rateSaved", { material: fmt.category(rate.category) }));
            } catch (e) {
              toast.error(errorMessage(t, e));
            } finally {
              setBusy(false);
            }
          }}
        >
          {t("common.save")}
        </Button>
        {err && dirty && <span className="text-xs text-danger">{t(`errors.${err}` as TKey)}</span>}
      </div>
    </div>
  );
}

export default function AdminRates() {
  const { t, pick } = useT();
  const rates = useData((db) => db.rates);
  if (!rates) return <PageSkeleton rows={5} />;
  const ordered = CATEGORY_IDS.map((c) => rates.find((r) => r.category === c)).filter((r): r is CategoryRate => !!r);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t("admin.ratesTitle")} description={t("admin.ratesBody", { city: pick(PRODUCT.pilotCity) })} />
      <Card className="overflow-hidden">
        <div className="hidden grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))_minmax(0,0.8fr)_auto] gap-3 border-b border-line bg-surface/60 px-4 py-2.5 text-xs font-semibold text-muted lg:grid">
          <span>{t("common.material")}</span>
          <span className="text-end">{t("admin.householdRate")}</span>
          <span className="text-end">{t("admin.partnerRate")}</span>
          <span className="text-end">{t("admin.pointsPerKg")}</span>
          <span className="text-end">{t("admin.margin")}</span>
          <span className="w-16" />
        </div>
        <div className="divide-y divide-line">
          {ordered.map((r) => (
            <RateRow key={`${r.category}-${r.updatedAt}`} rate={r} />
          ))}
        </div>
      </Card>
    </div>
  );
}
