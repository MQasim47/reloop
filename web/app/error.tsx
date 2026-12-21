"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/ui/states";

/** Any unexpected error in a route: friendly message and a retry, inside the normal shell. */
export default function RouteError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main className="mx-auto grid min-h-[60dvh] max-w-lg place-items-center p-6">
      <ErrorState onRetry={retry} />
    </main>
  );
}
