"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { MessageSquareWarning, Scale } from "lucide-react";
import { Suspense, useState } from "react";
import { toast } from "sonner";
import { useData, useMe, useRepo } from "@/lib/data/queries";
import { validateWeight } from "@/lib/domain/pickup";
import type { Batch, CategoryId, Dispute, Pickup } from "@/lib/domain/types";
import { errorMessage } from "@/lib/i18n/errors";
import { useT } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, PageHeader, SectionTitle } from "@/components/ui/card";
import { CategoryIcon } from "@/components/ui/category";
import { Segmented } from "@/components/ui/controls";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/field";
import { EmptyState, PageSkeleton } from "@/components/ui/states";
import { BatchChip, Badge } from "@/components/ui/status-chip";
import { WeightCheck } from "@/components/batch/batch-detail";

type Outcome = "upheld_collector" | "adjusted" | "cancelled";

function ResolveDisputeDialog({ dispute, pickup, onClose }: { dispute: Dispute; pickup: Pickup; onClose: () => void }) {
  const me = useMe();
  const repo = useRepo();
  const { t, fmt } = useT();
  const [outcome, setOutcome] = useState<Outcome>("upheld_collector");
  const [note, setNote] = useState("");
  const [weights, setWeights] = useState<Record<string, string>>(() =>
    Object.fromEntries(pickup.items.filter((i) => (i.actualKg ?? 0) > 0).map((i) => [i.category, String(i.actualKg)])),
  );
  const [busy, setBusy] = useState(false);
  const weightErrors = Object.values(weights).some((w) => validateWeight(Number(w)) !== null);
  const valid = note.trim().length >= 3 && !(outcome === "adjusted" && weightErrors);
  const outcomes: { value: Outcome; label: string }[] = [
    { value: "upheld_collector", label: t("admin.upholdCollector") },
    { value: "adjusted", label: t("admin.adjustWeights") },
    { value: "cancelled", label: t("admin.cancelPickup") },
  ];

  return (
    <DialogContent title={`${t("common.resolve")} · ${pickup.code}`} closeLabel={t("common.close")} className="sm:max-w-lg">
      <div className="flex flex-col gap-4 overflow-y-auto p-5">
        <div role="radiogroup" aria-label={t("common.resolve")} className="flex flex-col gap-2">
          {outcomes.map((o) => (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={outcome === o.value}
              onClick={() => setOutcome(o.value)}
              data-testid={`outcome-${o.value}`}
              className={cn(
                "flex items-center gap-3 rounded-md border p-3 text-start text-sm font-medium transition-colors",
                outcome === o.value ? "border-copper bg-copper-soft text-copper-fg" : "border-line-strong hover:bg-fg/5",
              )}
            >
              <span className={cn("size-4 rounded-full border-2", outcome === o.value ? "border-copper bg-copper shadow-[inset_0_0_0_2px_var(--raised)]" : "border-field")} />
              {o.label}
            </button>
          ))}
        </div>
        {outcome === "adjusted" && (
          <div className="flex flex-col gap-2">
            {Object.entries(weights).map(([cat, kg]) => (
              <label key={cat} className="flex items-center gap-3">
                <CategoryIcon category={cat as CategoryId} size="sm" />
                <span className="flex-1 text-sm font-medium">{fmt.category(cat as CategoryId)}</span>
                <Input
                  inputMode="decimal"
                  value={kg}
                  dir="ltr"
                  onChange={(e) => setWeights((w) => ({ ...w, [cat]: e.target.value.replace(/[^\d.]/g, "") }))}
                  className="num w-28 text-end"
                  aria-invalid={validateWeight(Number(kg)) ? true : undefined}
                />
                <span className="text-sm text-muted">{t("common.kg")}</span>
              </label>
            ))}
            {weightErrors && <p className="text-sm text-danger">{t("errors.weight")}</p>}
          </div>
        )}
        <Field label={t("admin.resolutionNote")}>
          {(p) => <Textarea {...p} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("admin.resolutionPlaceholder")} rows={3} data-testid="resolution-note" />}
        </Field>
      </div>
      <DialogFooter>
        <Button variant="ghost" onClick={onClose}>
          {t("common.cancel")}
        </Button>
        <Button
          disabled={!valid}
          loading={busy}
          data-testid="confirm-resolve"
          onClick={async () => {
            setBusy(true);
            try {
              await repo.admin.resolveDispute(
                dispute.id,
                me.id,
                outcome,
                note.trim(),
                outcome === "adjusted" ? Object.entries(weights).map(([c, kg]) => ({ category: c as CategoryId, actualKg: Number(kg) })) : undefined,
              );
              toast.success(t("toast.resolved"));
              onClose();
            } catch (e) {
              toast.error(errorMessage(t, e));
              setBusy(false);
            }
          }}
        >
          {t("common.resolve")}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}

function ResolveFlagDialog({ batch, onClose }: { batch: Batch; onClose: () => void }) {
  const me = useMe();
  const repo = useRepo();
  const { t } = useT();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <DialogContent title={`${t("admin.resolveFlag")} · ${batch.code}`} description={t("admin.resolveFlagBody")} closeLabel={t("common.close")}>
      <div className="p-5">
        <Field label={t("admin.resolutionNote")}>
          {(p) => <Textarea {...p} value={note} onChange={(e) => setNote(e.target.value)} rows={3} data-testid="flag-note" />}
        </Field>
      </div>
      <DialogFooter>
        <Button variant="ghost" onClick={onClose}>
          {t("common.cancel")}
        </Button>
        <Button
          disabled={note.trim().length < 3}
          loading={busy}
          data-testid="confirm-flag"
          onClick={async () => {
            setBusy(true);
            try {
              await repo.batches.resolveFlag(batch.id, me.id, note.trim());
              toast.success(t("toast.resolved"));
              onClose();
            } catch (e) {
              toast.error(errorMessage(t, e));
              setBusy(false);
            }
          }}
        >
          {t("admin.resolveFlag")}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}

function Disputes() {
  const { t, fmt } = useT();
  const router = useRouter();
  const params = useSearchParams();
  const tab = params.get("tab") === "flags" ? "flags" : "disputes";
  const [openDispute, setOpenDispute] = useState<string | null>(null);
  const [openFlag, setOpenFlag] = useState<string | null>(null);
  const data = useData((db) => ({
    disputes: [...db.disputes].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)),
    flags: db.batches.filter((b) => b.status === "FLAGGED" || b.status === "RESOLVED").sort((a, b) => Date.parse(b.receivedAt ?? "") - Date.parse(a.receivedAt ?? "")),
    pickups: db.pickups,
    users: db.users,
    recyclers: db.recyclers,
  }));
  if (!data) return <PageSkeleton />;
  const name = (id?: string) => data.users.find((u) => u.id === id)?.name ?? "";
  const open = data.disputes.filter((d) => d.status === "open");
  const closed = data.disputes.filter((d) => d.status !== "open");
  const openFlags = data.flags.filter((b) => b.status === "FLAGGED");
  const closedFlags = data.flags.filter((b) => b.status === "RESOLVED");
  const activeDispute = data.disputes.find((d) => d.id === openDispute);
  const activeDisputePickup = activeDispute && data.pickups.find((p) => p.id === activeDispute.pickupId);
  const activeFlag = data.flags.find((b) => b.id === openFlag);

  const disputeCard = (d: Dispute) => {
    const p = data.pickups.find((x) => x.id === d.pickupId);
    if (!p) return null;
    return (
      <Card key={d.id} className="p-5" data-testid="dispute-card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <Link href={`/admin/pickups/${p.id}`} className="num font-semibold hover:underline" dir="ltr">
              {p.code}
            </Link>
            <p className="text-sm text-muted">
              {t("admin.raisedBy", { name: name(d.raisedBy) })} · {fmt.relative(d.at)}
            </p>
          </div>
          {d.status === "open" ? <Badge tone="danger">{t("status.DISPUTED")}</Badge> : <Badge tone="spark">{t("admin.resolved")}</Badge>}
        </div>
        <p className="mt-3 font-medium">{t(`pickup.reasons.${d.reason}`)}</p>
        {d.details && <p className="mt-1 rounded-md bg-surface px-3 py-2 text-sm">“{d.details}”</p>}
        <div className="mt-3 flex flex-wrap gap-2">
          {p.items
            .filter((i) => (i.actualKg ?? 0) > 0)
            .map((i) => (
              <span key={i.category} className="inline-flex items-center gap-1.5 rounded-full bg-surface py-1 ps-1 pe-3 text-sm">
                <CategoryIcon category={i.category} size="sm" className="size-6 rounded-full" />
                <span className="num" dir="ltr">
                  {fmt.kg(i.actualKg ?? 0)}
                </span>
                <span className="text-muted">× {fmt.number(i.ratePkr ?? 0)}</span>
              </span>
            ))}
        </div>
        <p className="mt-3 text-sm text-muted">
          {t("common.collector")}: <span className="text-fg">{name(p.collectorId)}</span>
        </p>
        {d.resolution ? (
          <div className="mt-3 rounded-md bg-surface p-3 text-sm">
            <span className="font-semibold">
              {d.resolution.outcome === "upheld_collector" ? t("admin.upholdCollector") : d.resolution.outcome === "adjusted" ? t("admin.adjustWeights") : t("admin.cancelPickup")}
            </span>
            <p className="mt-1 text-muted">{d.resolution.note}</p>
          </div>
        ) : (
          <Button className="mt-4 w-full" onClick={() => setOpenDispute(d.id)} data-testid="resolve-dispute">
            {t("common.resolve")}
          </Button>
        )}
      </Card>
    );
  };

  const flagCard = (b: Batch) => (
    <div key={b.id} className="flex flex-col gap-2" data-testid="flag-card">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <CategoryIcon category={b.category} size="sm" />
        <Link href={`/admin/batches/${b.id}`} className="num font-semibold hover:underline" dir="ltr">
          {b.code}
        </Link>
        <BatchChip status={b.status} />
        <span className="text-muted">
          {name(b.collectorId)} → {data.recyclers.find((r) => r.id === b.recyclerId)?.name}
        </span>
      </div>
      <WeightCheck batch={b} />
      {b.status === "FLAGGED" && (
        <Button onClick={() => setOpenFlag(b.id)} data-testid="resolve-flag">
          {t("admin.resolveFlag")}
        </Button>
      )}
    </div>
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t("admin.disputesTitle")} description={t("admin.disputesBody")} />
      <Segmented
        value={tab}
        onChange={(v) => router.replace(v === "flags" ? "/admin/disputes?tab=flags" : "/admin/disputes")}
        label={t("admin.disputesTitle")}
        options={[
          { value: "disputes", label: t("admin.disputesTab"), count: open.length },
          { value: "flags", label: t("admin.flagsTab"), count: openFlags.length },
        ]}
      />

      {tab === "disputes" ? (
        <>
          {open.length === 0 ? (
            <Card>
              <EmptyState icon={MessageSquareWarning} title={t("admin.noDisputes")} compact />
            </Card>
          ) : (
            <div className="grid gap-3 lg:grid-cols-2">{open.map(disputeCard)}</div>
          )}
          {closed.length > 0 && (
            <section>
              <SectionTitle>{t("admin.resolved")}</SectionTitle>
              <div className="grid gap-3 opacity-90 lg:grid-cols-2">{closed.slice(0, 6).map(disputeCard)}</div>
            </section>
          )}
        </>
      ) : (
        <>
          {openFlags.length === 0 ? (
            <Card>
              <EmptyState icon={Scale} title={t("admin.noFlags")} compact />
            </Card>
          ) : (
            <div className="grid gap-6 lg:grid-cols-2">{openFlags.map(flagCard)}</div>
          )}
          {closedFlags.length > 0 && (
            <section>
              <SectionTitle>{t("admin.resolved")}</SectionTitle>
              <div className="grid gap-6 lg:grid-cols-2">{closedFlags.slice(0, 6).map(flagCard)}</div>
            </section>
          )}
        </>
      )}

      <Dialog open={!!activeDispute} onOpenChange={(o) => !o && setOpenDispute(null)}>
        {activeDispute && activeDisputePickup && <ResolveDisputeDialog dispute={activeDispute} pickup={activeDisputePickup} onClose={() => setOpenDispute(null)} />}
      </Dialog>
      <Dialog open={!!activeFlag} onOpenChange={(o) => !o && setOpenFlag(null)}>
        {activeFlag && <ResolveFlagDialog batch={activeFlag} onClose={() => setOpenFlag(null)} />}
      </Dialog>
    </div>
  );
}

export default function AdminDisputesPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Disputes />
    </Suspense>
  );
}

