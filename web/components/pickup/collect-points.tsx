"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { Pickup } from "@/lib/domain/types";
import { useRepo } from "@/lib/data/queries";
import { RepoError } from "@/lib/data/repository";
import { useT } from "@/lib/i18n/provider";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { LoopTracker } from "@/components/ui/loop-tracker";

/** "Collect N points": credits the points and celebrates the closed loop. */
export function CollectPointsButton({
  pickup,
  points,
  householdId,
  size = "lg",
  className,
}: {
  pickup: Pickup;
  points: number;
  householdId: string;
  size?: "md" | "lg";
  className?: string;
}) {
  const { t, fmt } = useT();
  const repo = useRepo();
  const reduce = useReducedMotion();
  const [busy, setBusy] = useState(false);
  const [celebrate, setCelebrate] = useState<number | null>(null);

  return (
    <>
      <Button
        variant="spark"
        size={size}
        loading={busy}
        className={className}
        data-testid="collect-points"
        onClick={async () => {
          setBusy(true);
          try {
            const p = await repo.pickups.collectPoints(pickup.id, householdId);
            setCelebrate(p);
            toast.success(t("toast.pointsCollected", { points: fmt.number(p) }));
          } catch (e) {
            toast.error(t("toast.error", { message: e instanceof RepoError ? e.code : String(e) }));
          } finally {
            setBusy(false);
          }
        }}
      >
        <Sparkles /> {t("pickup.collectPoints", { points: fmt.number(points) })}
      </Button>
      <Dialog open={celebrate !== null} onOpenChange={(o) => !o && setCelebrate(null)}>
        <DialogContent title={t("pickup.loopClosedTitle")} closeLabel={t("common.close")}>
          <div className="flex flex-col items-center pb-2 text-center">
            <div className="w-[220px]">
              <LoopTracker pickup={{ status: "REWARDED", events: [] }} size="md">
                <motion.span
                  initial={reduce ? false : { scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.5, type: "spring", bounce: 0.4 }}
                  className="num text-4xl font-medium"
                  dir="ltr"
                >
                  +{fmt.number(celebrate ?? 0)}
                </motion.span>
                <span className="text-xs font-semibold text-muted">{t("common.points")}</span>
              </LoopTracker>
            </div>
            <p className="mt-4 text-muted">{t("pickup.pointsCollected", { points: fmt.number(celebrate ?? 0) })}</p>
            <Button className="mt-6 w-full" variant="ink" onClick={() => setCelebrate(null)}>
              {t("common.done")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
