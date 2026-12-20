"use client";

import { useRouter } from "next/navigation";
import { Download, Search, SearchX } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { useData } from "@/lib/data/queries";
import { pickupTotals } from "@/lib/domain/pickup";
import { CATEGORY_IDS, PICKUP_STATUSES, type CategoryId, type PickupStatus } from "@/lib/domain/types";
import { useT } from "@/lib/i18n/provider";
import { Button } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/card";
import { CategoryDot } from "@/components/ui/category";
import { Table, TD, TH, THead, TR } from "@/components/ui/data-display";
import { Input, Select } from "@/components/ui/field";
import { EmptyState, PageSkeleton } from "@/components/ui/states";
import { StatusChip } from "@/components/ui/status-chip";
import { exportPickups } from "@/components/admin/exports";

const PAGE = 25;

export default function AdminPickups() {
  const { t, fmt } = useT();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<PickupStatus | "all">("all");
  const [material, setMaterial] = useState<CategoryId | "all">("all");
  const [limit, setLimit] = useState(PAGE);
  const db = useData((d) => d);

  const rows = useMemo(() => {
    if (!db) return [];
    const needle = q.trim().toLowerCase();
    const name = (id?: string) => (id ? (db.users.find((u) => u.id === id)?.name ?? "") : "");
    return [...db.pickups]
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .map((p) => ({ p, household: name(p.householdId), collector: name(p.collectorId), totals: pickupTotals(p.items) }))
      .filter(
        (r) =>
          (status === "all" || r.p.status === status) &&
          (material === "all" || r.p.items.some((i) => i.category === material)) &&
          (!needle || r.p.code.toLowerCase().includes(needle) || r.household.toLowerCase().includes(needle) || r.collector.toLowerCase().includes(needle) || r.p.address.area.toLowerCase().includes(needle)),
      );
  }, [db, q, status, material]);

  if (!db) return <PageSkeleton rows={6} />;
  const shown = rows.slice(0, limit);
  const filtered = q !== "" || status !== "all" || material !== "all";

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t("admin.pickupsTitle")}
        description={t("admin.pickupsBody")}
        actions={
          <Button
            variant="outline"
            onClick={() => {
              exportPickups(db);
              toast.success(t("toast.exported"));
            }}
          >
            <Download className="size-4" aria-hidden />
            {t("common.exportCsv")}
          </Button>
        }
      />
      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_12rem_12rem]">
        <div className="relative">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("common.search")} aria-label={t("common.search")} className="ps-9" />
        </div>
        <Select value={status} onChange={(e) => setStatus(e.target.value as PickupStatus | "all")} aria-label={t("common.status")}>
          <option value="all">{t("common.all")}</option>
          {PICKUP_STATUSES.map((s) => (
            <option key={s} value={s}>
              {t(`status.${s}`)}
            </option>
          ))}
        </Select>
        <Select value={material} onChange={(e) => setMaterial(e.target.value as CategoryId | "all")} aria-label={t("common.material")}>
          <option value="all">{t("common.all")}</option>
          {CATEGORY_IDS.map((c) => (
            <option key={c} value={c}>
              {fmt.category(c)}
            </option>
          ))}
        </Select>
      </div>

      {rows.length === 0 ? (
        <Card>
          <EmptyState
            icon={SearchX}
            title={t("common.noResults")}
            compact
            action={
              filtered && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setQ("");
                    setStatus("all");
                    setMaterial("all");
                  }}
                >
                  {t("common.clearFilters")}
                </Button>
              )
            }
          />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <THead>
                <TR>
                  <TH>{t("common.pickup")}</TH>
                  <TH>{t("common.household")}</TH>
                  <TH className="hidden md:table-cell">{t("common.collector")}</TH>
                  <TH className="hidden lg:table-cell">{t("common.area")}</TH>
                  <TH>{t("common.status")}</TH>
                  <TH className="text-end">{t("common.kg")}</TH>
                  <TH className="hidden text-end sm:table-cell">{t("common.pkr")}</TH>
                  <TH className="hidden xl:table-cell">{t("common.date")}</TH>
                </TR>
              </THead>
              <tbody>
                {shown.map(({ p, household, collector, totals }) => (
                  <TR
                    key={p.id}
                    className="cursor-pointer hover:bg-fg/[0.02]"
                    onClick={() => router.push(`/admin/pickups/${p.id}`)}
                    data-testid="admin-pickup-row"
                    data-code={p.code}
                  >
                    <TD>
                      <div className="flex items-center gap-2">
                        <a
                          href={`/admin/pickups/${p.id}`}
                          onClick={(e) => {
                            e.preventDefault();
                            router.push(`/admin/pickups/${p.id}`);
                          }}
                          className="num font-semibold hover:underline"
                          dir="ltr"
                        >
                          {p.code}
                        </a>
                        <span className="flex gap-0.5">
                          {p.items.map((i) => (
                            <CategoryDot key={i.category} category={i.category} />
                          ))}
                        </span>
                      </div>
                    </TD>
                    <TD>{household}</TD>
                    <TD className="hidden md:table-cell">{collector || <span className="text-subtle">—</span>}</TD>
                    <TD className="hidden lg:table-cell">{fmt.area(p.address.area)}</TD>
                    <TD>
                      <StatusChip status={p.status} />
                    </TD>
                    <TD className="num text-end" dir="ltr">
                      {totals.weighed ? fmt.number(totals.actualKg, 1) : <span className="text-muted">~{fmt.number(totals.estimatedKg, 1)}</span>}
                    </TD>
                    <TD className="num hidden text-end sm:table-cell">{totals.weighed ? fmt.number(totals.cashPkr) : "—"}</TD>
                    <TD className="hidden text-muted xl:table-cell">{fmt.date(p.createdAt, "medium")}</TD>
                  </TR>
                ))}
              </tbody>
            </Table>
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-line p-3 text-sm text-muted">
            <span>{t("common.showing", { count: shown.length, total: rows.length })}</span>
            {shown.length < rows.length && (
              <Button variant="ghost" size="sm" onClick={() => setLimit((l) => l + PAGE)}>
                {t("common.showMore")}
              </Button>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}
