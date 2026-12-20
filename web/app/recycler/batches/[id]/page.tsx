"use client";

import { useParams } from "next/navigation";
import { BatchDetail } from "@/components/batch/batch-detail";

export default function RecyclerBatchPage() {
  const { id } = useParams<{ id: string }>();
  return <BatchDetail batchId={id} scope="recycler" backHref="/recycler/history" />;
}
