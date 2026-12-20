"use client";

import { useParams } from "next/navigation";
import { BatchDetail } from "@/components/batch/batch-detail";

export default function AdminBatchPage() {
  const { id } = useParams<{ id: string }>();
  return <BatchDetail batchId={id} scope="admin" backHref="/admin/disputes?tab=flags" />;
}
