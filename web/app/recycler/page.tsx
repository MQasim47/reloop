"use client";

import Link from "next/link";
import { Boxes, CalendarCheck, ScanLine, Scale, Truck } from "lucide-react";
import { useData, useMe } from "@/lib/data/queries";
import { recyclerByUser } from "@/lib/data/selectors";
import { useT } from "@/lib/i18n/provider";
import { Button } from "@/components/ui/button";
import { Card, PageHeader, SectionTitle } from "@/components/ui/card";
import { StatTile } from "@/components/ui/data-display";
import { EmptyState, Notice, PageSkeleton } from "@/components/ui/states";
import { VerificationChip } from "@/components/ui/status-chip";
import { BatchRow } from "@/components/recycler/common";

export default function RecyclerIncoming() {
  const me = useMe();
  const { t, fmt } = useT();
  const data = useData((db) => {
    const recycler = recyclerByUser(db, me.id);
    const mine = recycler ? db.batches.filter((b) => b.recyclerId === recycler.id) : [];
    const now = new Date();
    const thisMonth = mine.filter((b) => {
      if (!b.receivedAt) return false;
      const d = new Date(b.receivedAt);
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    });
    return {
      recycler,
      incoming: mine.filter((b) => b.status === "IN_TRANSIT").sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)),
      monthKg: thisMonth.reduce((s, b) => s + (b.receivedKg ?? 0), 0),
      monthBatches: thisMonth.length,
      users: db.users,
    };
  });
  if (!data) return <PageSkeleton />;
  const name = (id: string) => data.users.find((u) => u.id === id)?.name ?? "";
  const incomingKg = data.incoming.reduce((s, b) => s + b.totalKg, 0);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={data.recycler?.name}
        title={t("recycler.incomingTitle")}
        description={t("recycler.incomingBody")}
        actions={
          <Button asChild size="lg">
            <Link href="/recycler/receive" data-testid="go-receive">
              <ScanLine className="size-5" aria-hidden />
              {t("recycler.receiveTitle")}
            </Link>
          </Button>
        }
      />
      {data.recycler && data.recycler.verification !== "verified" && (
        <Notice tone="warning" title={<VerificationChip status={data.recycler.verification} />}>
          {t("collector.pendingBody")}
        </Notice>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile icon={Truck} label={t("recycler.incomingTitle")} value={fmt.number(data.incoming.length)} />
        <StatTile icon={Scale} label={t("admin.expected")} value={fmt.number(incomingKg, 1)} unit={t("common.kg")} />
        <StatTile icon={CalendarCheck} label={t("recycler.thisMonth")} value={fmt.number(data.monthKg, 0)} unit={t("common.kg")} />
        <StatTile icon={Boxes} label={t("recycler.batchesThisMonth")} value={fmt.number(data.monthBatches)} />
      </div>

      <section>
        <SectionTitle>{t("recycler.incomingTitle")}</SectionTitle>
        {data.incoming.length === 0 ? (
          <Card>
            <EmptyState icon={Truck} title={t("recycler.incomingEmptyTitle")} body={t("recycler.incomingEmptyBody")} />
          </Card>
        ) : (
          <Card className="divide-y divide-line overflow-hidden">
            {data.incoming.map((b) => (
              <BatchRow
                key={b.id}
                batch={b}
                collectorName={name(b.collectorId)}
                href={`/recycler/batches/${b.id}`}
                action={
                  <Button asChild size="sm" variant="outline">
                    <Link href={`/recycler/receive?code=${b.code}`}>{t("recycler.receive")}</Link>
                  </Button>
                }
              />
            ))}
          </Card>
        )}
      </section>
    </div>
  );
}
