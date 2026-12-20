"use client";

import { Download, History } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useData, useMe } from "@/lib/data/queries";
import { recyclerByUser } from "@/lib/data/selectors";
import type { CategoryId } from "@/lib/domain/types";
import { CATEGORY_IDS } from "@/lib/domain/types";
import { useT } from "@/lib/i18n/provider";
import { downloadCsv } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/card";
import { Segmented } from "@/components/ui/controls";
import { Select } from "@/components/ui/field";
import { EmptyState, PageSkeleton } from "@/components/ui/states";
import { BatchRow } from "@/components/recycler/common";

type Filter = "all" | "flagged";

export default function RecyclerHistory() {
  const me = useMe();
  const { t, fmt } = useT();
  const [filter, setFilter] = useState<Filter>("all");
  const [material, setMaterial] = useState<CategoryId | "all">("all");
  const data = useData((db) => {
    const recycler = recyclerByUser(db, me.id);
    const received = recycler
      ? db.batches.filter((b) => b.recyclerId === recycler.id && b.status !== "IN_TRANSIT").sort((a, b) => Date.parse(b.receivedAt ?? b.createdAt) - Date.parse(a.receivedAt ?? a.createdAt))
      : [];
    return { received, users: db.users };
  });
  if (!data) return <PageSkeleton />;
  const name = (id: string) => data.users.find((u) => u.id === id)?.name ?? "";
  const flaggedCount = data.received.filter((b) => b.status === "FLAGGED" || b.status === "RESOLVED").length;
  const rows = data.received.filter(
    (b) => (filter === "all" || b.status === "FLAGGED" || b.status === "RESOLVED") && (material === "all" || b.category === material),
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t("recycler.historyTitle")}
        actions={
          <Button
            variant="outline"
            disabled={rows.length === 0}
            onClick={() => {
              downloadCsv("reloop-received-batches.csv", [
                ["code", "material", "collector", "expected_kg", "received_kg", "variance", "status", "received_at"],
                ...rows.map((b) => [b.code, b.category, name(b.collectorId), b.totalKg, b.receivedKg, b.variance, b.status, b.receivedAt]),
              ]);
              toast.success(t("toast.exported"));
            }}
          >
            <Download className="size-4" aria-hidden />
            {t("common.exportCsv")}
          </Button>
        }
      />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Segmented<Filter>
          value={filter}
          onChange={setFilter}
          label={t("recycler.historyTitle")}
          options={[
            { value: "all", label: t("common.all"), count: data.received.length },
            { value: "flagged", label: t("batchStatus.FLAGGED"), count: flaggedCount },
          ]}
        />
        <Select aria-label={t("common.material")} value={material} onChange={(e) => setMaterial(e.target.value as CategoryId | "all")} className="sm:w-56">
          <option value="all">{t("common.all")}</option>
          {CATEGORY_IDS.map((c) => (
            <option key={c} value={c}>
              {fmt.category(c)}
            </option>
          ))}
        </Select>
      </div>
      {data.received.length === 0 ? (
        <Card>
          <EmptyState icon={History} title={t("recycler.historyEmptyTitle")} body={t("recycler.historyEmptyBody")} />
        </Card>
      ) : rows.length === 0 ? (
        <Card>
          <EmptyState
            icon={History}
            title={t("common.noResults")}
            compact
            action={
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setFilter("all");
                  setMaterial("all");
                }}
              >
                {t("common.clearFilters")}
              </Button>
            }
          />
        </Card>
      ) : (
        <Card className="divide-y divide-line overflow-hidden">
          {rows.map((b) => (
            <BatchRow key={b.id} batch={b} collectorName={name(b.collectorId)} href={`/recycler/batches/${b.id}`} />
          ))}
        </Card>
      )}
    </div>
  );
}
