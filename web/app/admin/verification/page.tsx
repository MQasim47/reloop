"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, IdCard, MapPin, ShieldCheck, Truck, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { VEHICLES_UR } from "@/lib/data/areas";
import { useData, useRepo } from "@/lib/data/queries";
import { errorMessage } from "@/lib/i18n/errors";
import { useT } from "@/lib/i18n/provider";
import { Button } from "@/components/ui/button";
import { Card, PageHeader, SectionTitle } from "@/components/ui/card";
import { CategoryLabel } from "@/components/ui/category";
import { Avatar } from "@/components/ui/data-display";
import { EmptyState, PageSkeleton } from "@/components/ui/states";
import { VerificationChip } from "@/components/ui/status-chip";

function Application({
  title,
  subtitle,
  applied,
  details,
  onDecide,
  testId,
}: {
  title: string;
  subtitle: ReactNode;
  applied: string;
  details: ReactNode;
  onDecide: (d: "verified" | "rejected") => Promise<void>;
  testId: string;
}) {
  const { t } = useT();
  const [busy, setBusy] = useState<"verified" | "rejected" | null>(null);
  const decide = async (d: "verified" | "rejected") => {
    setBusy(d);
    try {
      await onDecide(d);
    } finally {
      setBusy(null);
    }
  };
  return (
    <motion.div layout exit={{ opacity: 0, x: 40 }} transition={{ duration: 0.2 }}>
      <Card className="p-5" data-testid={testId}>
        <div className="flex items-start gap-4">
          <Avatar name={title} className="size-12" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-semibold">{title}</h3>
              <VerificationChip status="pending" />
            </div>
            <p className="text-sm text-muted">{subtitle}</p>
            <p className="mt-0.5 text-xs text-subtle">{applied}</p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">{details}</div>
        <div className="mt-5 flex gap-2">
          <Button variant="danger-outline" className="flex-1" loading={busy === "rejected"} disabled={busy !== null} onClick={() => decide("rejected")}>
            <X className="size-4" aria-hidden />
            {t("common.reject")}
          </Button>
          <Button className="flex-[2]" loading={busy === "verified"} disabled={busy !== null} onClick={() => decide("verified")} data-testid="approve">
            <Check className="size-4" aria-hidden />
            {t("common.approve")}
          </Button>
        </div>
      </Card>
    </motion.div>
  );
}

const Detail = ({ icon: Icon, children }: { icon: typeof MapPin; children: ReactNode }) => (
  <span className="inline-flex items-center gap-1.5 text-muted">
    <Icon className="size-4 text-copper" aria-hidden />
    <span className="text-fg">{children}</span>
  </span>
);

export default function AdminVerification() {
  const repo = useRepo();
  const { t, fmt, locale } = useT();
  const data = useData((db) => ({
    collectors: db.collectors
      .filter((c) => c.verification === "pending")
      .map((c) => ({ c, u: db.users.find((u) => u.id === c.userId)! }))
      .filter((x) => x.u),
    recyclers: db.recyclers.filter((r) => r.verification === "pending"),
    recyclerUsers: db.users,
  }));
  if (!data) return <PageSkeleton />;

  const done = (name: string, d: "verified" | "rejected") => toast.success(t(d === "verified" ? "toast.approved" : "toast.rejected", { name }));
  const fail = (e: unknown) => toast.error(errorMessage(t, e));

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title={t("admin.verificationTitle")} description={t("admin.verificationBody")} />
      <section>
        <SectionTitle>
          {t("admin.collectors")} <span className="num text-muted">({data.collectors.length})</span>
        </SectionTitle>
        {data.collectors.length === 0 ? (
          <Card>
            <EmptyState icon={ShieldCheck} title={t("admin.queueEmpty")} compact />
          </Card>
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            <AnimatePresence>
              {data.collectors.map(({ c, u }) => (
                <Application
                  key={c.userId}
                  testId={`application-${c.userId}`}
                  title={u.name}
                  subtitle={
                    <span dir="ltr" className="num">
                      {u.phone}
                    </span>
                  }
                  applied={t("admin.applied", { date: fmt.date(c.appliedAt, "medium") })}
                  details={
                    <>
                      <Detail icon={IdCard}>
                        <span dir="ltr">{c.cnicMasked}</span>
                      </Detail>
                      <Detail icon={Truck}>{locale === "ur" ? (VEHICLES_UR[c.vehicle] ?? c.vehicle) : c.vehicle}</Detail>
                      <Detail icon={MapPin}>{c.areas.map((a) => fmt.area(a)).join(locale === "ur" ? "، " : ", ")}</Detail>
                      <Detail icon={ShieldCheck}>{t("admin.years", { n: c.yearsActive })}</Detail>
                    </>
                  }
                  onDecide={async (d) => {
                    try {
                      await repo.admin.verifyCollector(c.userId, d);
                      done(u.name, d);
                    } catch (e) {
                      fail(e);
                    }
                  }}
                />
              ))}
            </AnimatePresence>
          </div>
        )}
      </section>

      <section>
        <SectionTitle>
          {t("admin.recyclers")} <span className="num text-muted">({data.recyclers.length})</span>
        </SectionTitle>
        {data.recyclers.length === 0 ? (
          <Card>
            <EmptyState icon={ShieldCheck} title={t("admin.queueEmpty")} compact />
          </Card>
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            <AnimatePresence>
              {data.recyclers.map((r) => (
                <Application
                  key={r.id}
                  testId={`application-${r.id}`}
                  title={r.name}
                  subtitle={data.recyclerUsers.find((u) => u.id === r.userId)?.name}
                  applied={t("admin.applied", { date: fmt.date(r.appliedAt, "medium") })}
                  details={
                    <>
                      <Detail icon={MapPin}>{r.address}</Detail>
                      <span className="flex flex-wrap gap-3">
                        {r.materials.map((m) => (
                          <CategoryLabel key={m} category={m} />
                        ))}
                      </span>
                    </>
                  }
                  onDecide={async (d) => {
                    try {
                      await repo.admin.verifyRecycler(r.id, d);
                      done(r.name, d);
                    } catch (e) {
                      fail(e);
                    }
                  }}
                />
              ))}
            </AnimatePresence>
          </div>
        )}
      </section>
    </div>
  );
}
