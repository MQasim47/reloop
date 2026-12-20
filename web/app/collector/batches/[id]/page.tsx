"use client";

import { useParams } from "next/navigation";
import { BatchDetail } from "@/components/batch/batch-detail";
import { VerifiedOnly } from "@/components/collector/common";

export default function CollectorBatchPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <VerifiedOnly>
      <BatchDetail batchId={id} scope="collector" backHref="/collector/batches" />
    </VerifiedOnly>
  );
}
