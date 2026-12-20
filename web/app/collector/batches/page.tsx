"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Boxes, ChevronRight, Truck } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useData, useMe, useRepo } from "@/lib/data/queries";
import { collectorState } from "@/lib/data/selectors";
import type { BatchGroup } from "@/lib/domain/batch";
import type { RecyclingPartner } from "@/lib/domain/types";
import { errorMessage } from "@/lib/i18n/errors";
import { useT } from "@/lib/i18n/provider";
import { Button } from "@/components/ui/button";
import { Card, PageHeader, SectionTitle } from "@/components/ui/card";
import { CategoryIcon } from "@/components/ui/category";
import { Select } from "@/components/ui/field";
import { EmptyState, PageSkeleton } from "@/components/ui/states";
import { BatchChip } from "@/components/ui/status-chip";
import { VerifiedOnly } from "@/components/collector/common";

function GroupCard({ group, recyclers }: { group: BatchGroup; recyclers: RecyclingPartner[] }) {
  const me = useMe();
  const repo = useRepo();
  const router = useRouter();
  const { t, fmt } = useT();
  const options = recyclers.filter((r) => r.verification === "verified" && r.materials.includes(group.category));
  const [recycler, setRecycler] = useState(options[0]?.id ?? "");
  const [busy, setBusy] = useState(false);
  const pickupCount = new Set(group.items.map((i) => i.pickupId)).size;

  return (
    <Card className="p-5" data-testid={`group-${group.category}`}>
      <div className="flex items-center gap-4">
        <CategoryIcon category={group.category} size="lg" />
        <div className="min-w-0 flex-1">
          <h3 className="text-lg font-semibold">{fmt.category(group.category)}</h3>
          <p className="text-sm text-muted">{pickupCount === 1 ? t("collector.fromPickupsOne") : t("collector.fromPickups", { n: pickupCount })}</p>
        </div>
        <div className="num text-3xl" dir="ltr">
          {fmt.kg(group.totalKg)}
        </div>
      </div>
      {options.length === 0 ? (
        <p className="mt-4 rounded-md bg-warning-soft p-3 text-sm text-warning">{t("collector.noRecycler")}</p>
      ) : (
        <div className="mt-4 flex flex-col gap-2">
          <Select aria-label={t("collector.chooseRecycler")} value={recycler} onChange={(e) => setRecycler(e.target.value)} className="h-12">
            {options.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </Select>
          <Button
            size="lg"
            loading={busy}
            data-testid={`create-batch-${group.category}`}
            onClick={async () => {
              setBusy(true);
              try {
                const b = await repo.batches.create(me.id, group.category, recycler);
                toast.success(t("toast.batchCreated", { code: b.code }));
                router.push(`/collector/batches/${b.id}`);
              } catch (e) {
                toast.error(errorMessage(t, e));
                setBusy(false);
              }
            }}
          >
            <Truck className="size-5" aria-hidden />
            {t("collector.createBatch")}
          </Button>
        </div>
      )}
    </Card>
  );
}

function Batches() {
  const me = useMe();
  const { t, fmt } = useT();
  const [showAll, setShowAll] = useState(false);
  const data = useData((db) => ({ ...collectorState(db, me.id), recyclers: db.recyclers }));
  if (!data) return <PageSkeleton />;
  const shown = showAll ? data.batches : data.batches.slice(0, 8);
  const recyclerName = (id: string) => data.recyclers.find((r) => r.id === id)?.name ?? "";

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title={t("collector.batchesTitle")} description={t("collector.readyBody")} />
      <section>
        <SectionTitle>{t("collector.readyTitle")}</SectionTitle>
        {data.ready.length === 0 ? (
          <Card>
            <EmptyState icon={Boxes} title={t("collector.readyEmptyTitle")} body={t("collector.readyEmptyBody")} compact />
          </Card>
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {data.ready.map((g) => (
              <GroupCard key={g.category} group={g} recyclers={data.recyclers} />
            ))}
          </div>
        )}
      </section>

      <section>
        <SectionTitle>{t("collector.batchList")}</SectionTitle>
        {data.batches.length === 0 ? (
          <Card>
            <EmptyState icon={Truck} title={t("collector.batchListEmpty")} compact />
          </Card>
        ) : (
          <Card className="divide-y divide-line overflow-hidden">
            {shown.map((b) => (
              <Link key={b.id} href={`/collector/batches/${b.id}`} className="flex items-center gap-3 p-4 transition-colors hover:bg-fg/[0.02]" data-testid="batch-row">
                <CategoryIcon category={b.category} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="num font-semibold" dir="ltr">
                      {b.code}
                    </span>
                    <BatchChip status={b.status} />
                  </div>
                  <p className="truncate text-sm text-muted">
                    {recyclerName(b.recyclerId)} · {fmt.date(b.createdAt, "medium")}
                  </p>
                </div>
                <div className="text-end">
                  <div className="num" dir="ltr">
                    {fmt.kg(b.receivedKg ?? b.totalKg)}
                  </div>
                  {b.variance !== undefined && <div className="text-xs text-muted">{fmt.percent(b.variance, 1, true)}</div>}
                </div>
                <ChevronRight className="size-5 text-subtle flip-rtl" aria-hidden />
              </Link>
            ))}
            {!showAll && data.batches.length > shown.length && (
              <button type="button" onClick={() => setShowAll(true)} className="w-full p-3 text-sm font-semibold text-copper-fg hover:bg-fg/[0.02]">
                {t("common.viewAll")} ({fmt.number(data.batches.length)})
              </button>
            )}
          </Card>
        )}
      </section>
    </div>
  );
}

export default function CollectorBatchesPage() {
  return (
    <VerifiedOnly>
      <Batches />
    </VerifiedOnly>
  );
}
