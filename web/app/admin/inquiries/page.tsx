"use client";

import Link from "next/link";
import { Check, ExternalLink, Inbox, Phone } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useData, useRepo } from "@/lib/data/queries";
import type { PartnerInquiry } from "@/lib/domain/types";
import { useT } from "@/lib/i18n/provider";
import { Button } from "@/components/ui/button";
import { Card, CardBody, PageHeader } from "@/components/ui/card";
import { Segmented } from "@/components/ui/controls";
import { EmptyState, PageSkeleton } from "@/components/ui/states";
import { Badge } from "@/components/ui/status-chip";

const TYPE_KEY = {
  recycler: "site.partner.typeRecycler",
  business: "site.partner.typeBusiness",
  collector: "site.partner.typeCollector",
  ngo: "site.partner.typeNgo",
  other: "site.partner.typeOther",
} as const;

function InquiryCard({ inquiry }: { inquiry: PartnerInquiry }) {
  const repo = useRepo();
  const { t, fmt } = useT();
  const [busy, setBusy] = useState(false);
  return (
    <Card className={inquiry.handled ? "opacity-75" : ""} data-testid="inquiry">
      <CardBody className="flex flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="font-semibold">{inquiry.name}</h3>
            <p className="text-sm text-muted">
              {inquiry.organisation} · {inquiry.city}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone="copper">{t(TYPE_KEY[inquiry.type])}</Badge>
            {inquiry.handled ? <Badge tone="spark">{t("admin.handled")}</Badge> : <Badge tone="info">{t("admin.open")}</Badge>}
          </div>
        </div>
        <p className="rounded-md bg-surface px-3 py-2 text-sm">{inquiry.message}</p>
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
          <span>{fmt.relative(inquiry.at)}</span>
          <a href={`tel:${inquiry.phone.replace(/\s/g, "")}`} className="ms-auto inline-flex items-center gap-1.5 font-medium text-fg hover:underline" dir="ltr">
            <Phone className="size-4" aria-hidden />
            {inquiry.phone}
          </a>
          <Button
            size="sm"
            variant={inquiry.handled ? "ghost" : "outline"}
            loading={busy}
            onClick={async () => {
              setBusy(true);
              await repo.admin.markInquiryHandled(inquiry.id, !inquiry.handled);
              setBusy(false);
              toast.success(t("toast.saved"));
            }}
          >
            {!inquiry.handled && <Check className="size-4" aria-hidden />}
            {inquiry.handled ? t("admin.open") : t("admin.markHandled")}
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}

export default function AdminInquiries() {
  const { t } = useT();
  const [filter, setFilter] = useState<"open" | "all">("open");
  const inquiries = useData((db) => [...db.inquiries].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)));
  if (!inquiries) return <PageSkeleton />;
  const open = inquiries.filter((i) => !i.handled);
  const rows = filter === "open" ? open : inquiries;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t("admin.inquiriesTitle")}
        description={t("admin.inquiriesBody")}
        actions={
          <Button asChild variant="outline">
            <Link href="/#partner" target="_blank">
              <ExternalLink className="size-4" aria-hidden />
              {t("admin.openSite")}
            </Link>
          </Button>
        }
      />
      <Segmented
        value={filter}
        onChange={setFilter}
        label={t("admin.inquiriesTitle")}
        options={[
          { value: "open", label: t("admin.open"), count: open.length },
          { value: "all", label: t("common.all"), count: inquiries.length },
        ]}
      />
      {rows.length === 0 ? (
        <Card>
          <EmptyState icon={Inbox} title={t("admin.inquiriesEmpty")} compact />
        </Card>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {rows.map((i) => (
            <InquiryCard key={i.id} inquiry={i} />
          ))}
        </div>
      )}
    </div>
  );
}
