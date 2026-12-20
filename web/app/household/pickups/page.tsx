"use client";

import Link from "next/link";
import { Package, Plus, Search } from "lucide-react";
import { useState } from "react";
import { useData, useMe } from "@/lib/data/queries";
import { householdPickups } from "@/lib/data/selectors";
import { isActive, isSettled } from "@/lib/domain/status";
import { CATEGORY_IDS, type CategoryId, type PickupStatus } from "@/lib/domain/types";
import { useT } from "@/lib/i18n/provider";
import { Button } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/card";
import { Segmented } from "@/components/ui/controls";
import { Input, Select } from "@/components/ui/field";
import { EmptyState, PageSkeleton } from "@/components/ui/states";
import { PickupRow } from "@/components/pickup/parts";

type Filter = "all" | "active" | "done" | "cancelled";

export default function HistoryPage() {
  const me = useMe();
  const { t, fmt } = useT();
  const [filter, setFilter] = useState<Filter>("all");
  const [material, setMaterial] = useState<CategoryId | "all">("all");
  const [q, setQ] = useState("");
  const pickups = useData((db) => householdPickups(db, me.id));
  if (!pickups) return <PageSkeleton />;

  const match: Record<Filter, (s: PickupStatus) => boolean> = {
    all: () => true,
    active: (s) => isActive(s) || s === "IN_BATCH" || s === "CONFIRMED" || s === "DELIVERED",
    done: (s) => isSettled(s) && s !== "CONFIRMED" && s !== "IN_BATCH" && s !== "DELIVERED",
    cancelled: (s) => s === "CANCELLED",
  };
  const shown = pickups.filter(
    (p) =>
      match[filter](p.status) &&
      (material === "all" || p.items.some((i) => i.category === material)) &&
      (!q || p.code.toLowerCase().includes(q.trim().toLowerCase())),
  );
  const count = (f: Filter) => pickups.filter((p) => match[f](p.status)).length;

  return (
    <div>
      <PageHeader
        title={t("history.title")}
        actions={
          <Button asChild>
            <Link href="/household/book">
              <Plus /> {t("household.bookCta")}
            </Link>
          </Button>
        }
      />
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Segmented
          label={t("common.status")}
          value={filter}
          onChange={setFilter}
          size="sm"
          options={[
            { value: "all", label: t("history.filterAll"), count: count("all") },
            { value: "active", label: t("history.filterActive"), count: count("active") },
            { value: "done", label: t("history.filterDone"), count: count("done") },
            { value: "cancelled", label: t("history.filterCancelled"), count: count("cancelled") },
          ]}
        />
        <div className="flex gap-2">
          <div className="relative flex-1 lg:w-56">
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("history.searchPlaceholder")} aria-label={t("history.searchPlaceholder")} className="ps-9" />
          </div>
          <div className="w-44">
            <Select value={material} onChange={(e) => setMaterial(e.target.value as CategoryId | "all")} aria-label={t("history.materialFilter")}>
              <option value="all">{t("common.all")}</option>
              {CATEGORY_IDS.map((c) => (
                <option key={c} value={c}>
                  {fmt.category(c)}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </div>
      <Card>
        {shown.length === 0 ? (
          <EmptyState
            icon={Package}
            title={pickups.length === 0 ? t("history.emptyTitle") : t("common.noResults")}
            body={pickups.length === 0 ? t("history.emptyBody") : undefined}
            action={
              pickups.length > 0 && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setFilter("all");
                    setMaterial("all");
                    setQ("");
                  }}
                >
                  {t("common.clearFilters")}
                </Button>
              )
            }
          />
        ) : (
          <div className="flex flex-col divide-y divide-line p-1.5 sm:p-2">
            {shown.map((p) => (
              <PickupRow key={p.id} pickup={p} href={`/household/pickups/${p.id}`} />
            ))}
          </div>
        )}
      </Card>
      <p className="mt-3 text-xs text-muted">{t("common.showing", { count: shown.length, total: pickups.length })}</p>
    </div>
  );
}
