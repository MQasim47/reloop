"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import type { Batch } from "@/lib/domain/types";
import { useT } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";
import { CategoryIcon } from "@/components/ui/category";
import { BatchChip } from "@/components/ui/status-chip";

/** One batch in a recycler list: material, code, collector, weight and status. */
export function BatchRow({ batch, collectorName, href, action }: { batch: Batch; collectorName: string; href: string; action?: ReactNode }) {
  const { t, fmt } = useT();
  const received = batch.receivedKg !== undefined;
  return (
    <div className="flex items-center gap-3 p-4" data-testid="recycler-batch" data-code={batch.code}>
      <Link href={href} className="flex min-w-0 flex-1 items-center gap-3">
        <CategoryIcon category={batch.category} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="num font-semibold" dir="ltr">
              {batch.code}
            </span>
            <BatchChip status={batch.status} />
          </div>
          <p className="truncate text-sm text-muted">
            {t("recycler.from", { name: collectorName })} · {fmt.date(received ? batch.receivedAt! : batch.createdAt, "medium")}
          </p>
        </div>
        <div className="text-end">
          <div className="num" dir="ltr">
            {fmt.kg(batch.receivedKg ?? batch.totalKg)}
          </div>
          {batch.variance !== undefined && (
            <div className={cn("num text-xs", batch.status === "FLAGGED" ? "text-danger" : "text-muted")} dir="ltr">
              {fmt.percent(batch.variance, 1, true)}
            </div>
          )}
        </div>
        {!action && <ChevronRight className="size-5 text-subtle flip-rtl" aria-hidden />}
      </Link>
      {action}
    </div>
  );
}
