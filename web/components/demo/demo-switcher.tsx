"use client";

import { useRouter } from "next/navigation";
import { Factory, House, RotateCcw, ShieldCheck, Truck, ChevronUp, type LucideIcon } from "lucide-react";
import { Popover } from "radix-ui";
import { useState } from "react";
import { toast } from "sonner";
import { DEMO_USERS } from "@/lib/data/db";
import { useDataMode, useRepo, useSession } from "@/lib/data/queries";
import type { Role } from "@/lib/domain/types";
import { useT } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { NAV } from "@/components/shell/nav-config";

export const ROLE_ICON: Record<Role, LucideIcon> = {
  household: House,
  collector: Truck,
  recycler: Factory,
  admin: ShieldCheck,
};

const ROLES: Role[] = ["household", "collector", "recycler", "admin"];

/** Signs in as a role's demo account and opens its app. */
export function useSwitchRole() {
  const { signIn } = useSession();
  const router = useRouter();
  const { t } = useT();
  return (role: Role, opts?: { silent?: boolean }) => {
    signIn(DEMO_USERS[role]);
    router.push(NAV[role].home);
    if (!opts?.silent) toast(t("demo.switched", { role: t(`roles.${role}`) }));
  };
}

export function DemoSwitcher() {
  const { t } = useT();
  const { role } = useSession();
  const repo = useRepo();
  const switchRole = useSwitchRole();
  const [open, setOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);
  const { demo: DEMO_MODE } = useDataMode();

  if (!DEMO_MODE) return null;
  const Current = role ? ROLE_ICON[role] : House;

  return (
    <>
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger asChild>
          <button
            type="button"
            data-testid="demo-switcher"
            className="fixed end-4 bottom-[calc(84px+env(safe-area-inset-bottom))] z-40 flex h-11 items-center gap-2 rounded-full bg-ink ps-2 pe-2 sm:pe-3.5 text-sm font-semibold text-bone shadow-e2 ring-1 ring-white/10 transition-transform hover:-translate-y-0.5 lg:bottom-6"
            aria-label={t("demo.switcherTitle")}
          >
            <span className="grid size-7 place-items-center rounded-full bg-[var(--color-brand-copper)] text-ink">
              <Current className="size-4" aria-hidden />
            </span>
            <span className="hidden sm:inline">{role ? t(`roles.${role}`) : t("demo.badge")}</span>
            <ChevronUp className={cn("hidden size-4 opacity-60 transition-transform sm:block", open && "rotate-180")} aria-hidden />
          </button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            side="top"
            align="end"
            sideOffset={10}
            className="z-50 w-[300px] rounded-lg bg-ink p-2 text-bone shadow-e2 ring-1 ring-white/10 data-[state=open]:animate-[dialog-in_160ms_var(--ease-loop)]"
          >
            <div className="flex items-center justify-between px-2.5 pt-2 pb-1">
              <span className="text-[11px] font-semibold tracking-wider text-[#A9A4B5] uppercase">{t("demo.switcherTitle")}</span>
              <span className="rounded-full bg-[var(--color-brand-spark)] px-2 py-0.5 text-[10px] font-bold text-ink">{t("demo.badge")}</span>
            </div>
            <p className="px-2.5 pb-2 text-xs text-[#A9A4B5]">{t("demo.switcherHint")}</p>
            <div className="flex flex-col gap-0.5">
              {ROLES.map((r) => {
                const Icon = ROLE_ICON[r];
                const active = role === r;
                return (
                  <button
                    key={r}
                    type="button"
                    data-testid={`switch-${r}`}
                    onClick={() => {
                      setOpen(false);
                      switchRole(r);
                    }}
                    className={cn("flex items-center gap-3 rounded-md p-2.5 text-start transition-colors", active ? "bg-white/10" : "hover:bg-white/[0.06]")}
                  >
                    <span className={cn("grid size-9 place-items-center rounded-md", active ? "bg-[var(--color-brand-copper)] text-ink" : "bg-white/[0.08]")}>
                      <Icon className="size-[18px]" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">{t(`roles.${r}`)}</span>
                      <span className="block truncate text-xs text-[#A9A4B5]">{t(`roles.${r}Desc`)}</span>
                    </span>
                    {active && <span className="size-2 rounded-full bg-[var(--color-brand-spark)]" aria-hidden />}
                  </button>
                );
              })}
            </div>
            <div className="mt-1 border-t border-white/10 pt-1">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setConfirmReset(true);
                }}
                className="flex w-full items-center gap-3 rounded-md p-2.5 text-sm font-semibold text-[#A9A4B5] transition-colors hover:bg-white/[0.06] hover:text-bone"
              >
                <RotateCcw className="size-4" aria-hidden />
                {t("demo.reset")}
              </button>
            </div>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>

      <Dialog open={confirmReset} onOpenChange={setConfirmReset}>
        <DialogContent title={t("demo.resetConfirmTitle")} description={t("demo.resetConfirmBody")} closeLabel={t("common.close")}>
          <DialogFooter className="mt-2">
            <Button variant="ghost" onClick={() => setConfirmReset(false)}>
              {t("common.cancel")}
            </Button>
            <Button
              variant="danger"
              loading={resetting}
              onClick={async () => {
                setResetting(true);
                await repo.demo.reset();
                setResetting(false);
                setConfirmReset(false);
                toast.success(t("demo.resetDone"));
              }}
            >
              <RotateCcw /> {t("demo.reset")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
