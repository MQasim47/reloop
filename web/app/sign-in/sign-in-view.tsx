"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, MessageSquareText } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { DEMO_OTP, PRODUCT } from "@/lib/config";
import { DEMO_USERS } from "@/lib/data/db";
import { useDataMode, useRepo, useSession } from "@/lib/data/queries";
import { RepoError } from "@/lib/data/repository";
import type { Role } from "@/lib/domain/types";
import { useT } from "@/lib/i18n/provider";
import { isPakMobile } from "@/lib/utils";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { LoopTracker } from "@/components/ui/loop-tracker";
import { LanguageToggle, ThemeToggle } from "@/components/shell/preferences";
import { NAV } from "@/components/shell/nav-config";
import { ROLE_ICON } from "@/components/demo/demo-switcher";
import { LiveSignIn } from "./live-sign-in";

const DEMO_LABEL: Record<Role, "auth.demoHousehold" | "auth.demoCollector" | "auth.demoRecycler" | "auth.demoAdmin"> = {
  household: "auth.demoHousehold",
  collector: "auth.demoCollector",
  recycler: "auth.demoRecycler",
  admin: "auth.demoAdmin",
};

function safeNext(next: string | undefined, role: Role): string {
  const home = NAV[role].home;
  if (!next || !next.startsWith(`/${role}`)) return home;
  return next;
}

export function SignInView({ next }: { next?: string }) {
  const { t } = useT();
  const repo = useRepo();
  const { signIn, ready } = useSession();
  const { demo: DEMO_MODE, live: LIVE_MODE } = useDataMode();
  const router = useRouter();
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [phone, setPhone] = useState("");
  const [busyRole, setBusyRole] = useState<Role | null>(null);

  const phoneForm = useForm<{ phone: string }>({
    resolver: zodResolver(z.object({ phone: z.string().refine(isPakMobile, { message: "phone" }) })),
    defaultValues: { phone: "" },
  });
  const codeForm = useForm<{ code: string }>({
    resolver: zodResolver(z.object({ code: z.string().regex(/^\d{4}$/, { message: "otp" }) })),
    defaultValues: { code: "" },
  });

  const finish = (userId: string, role: Role, name: string) => {
    signIn(userId);
    toast.success(t("auth.welcome", { name: name.split(" ")[0] }));
    router.push(safeNext(next, role));
  };

  const demo = async (role: Role) => {
    setBusyRole(role);
    try {
      const u = await repo.auth.demoUser(role);
      finish(u.id, u.role, u.name);
    } finally {
      setBusyRole(null);
    }
  };

  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      {/* Brand panel */}
      <aside className="grain relative hidden flex-col justify-between overflow-hidden bg-panel p-10 text-on-panel lg:flex xl:p-14">
        <Link href="/" aria-label={t("brand.homeLink")}>
          <Logo />
        </Link>
        <div className="mx-auto w-full max-w-[340px]">
          <LoopTracker
            pickup={{ status: "DELIVERED", events: [] }}
            size="lg"
            className="[--bg:var(--panel)] [--fg:var(--on-panel)] [--muted:var(--on-panel-muted)] [--track:#4a4664]"
          />
        </div>
        <div className="max-w-md">
          <h2 className="font-display text-3xl leading-tight font-medium tracking-tight">{t("auth.sideTitle")}</h2>
          <p className="mt-3 text-on-panel-muted">{t("auth.sideBody")}</p>
        </div>
      </aside>

      {/* Form */}
      <main className="flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <Link href="/" className="lg:invisible" aria-label={t("brand.homeLink")}>
            <Logo />
          </Link>
          <div className="flex items-center">
            <LanguageToggle />
            <ThemeToggle />
          </div>
        </div>

        <div className="mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center py-10">
          <h1 className="font-display text-[34px] leading-tight font-medium tracking-tight">{t("auth.title", { name: PRODUCT.name })}</h1>
          <p className="mt-2 text-muted">{t("auth.subtitle")}</p>

          {LIVE_MODE ? (
            <LiveSignIn next={next} />
          ) : (
          <div className="mt-8">
            <AnimatePresence mode="wait" initial={false}>
              {step === "phone" ? (
                <motion.form
                  key="phone"
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 12 }}
                  transition={{ duration: 0.2 }}
                  onSubmit={phoneForm.handleSubmit((v) => {
                    setPhone(v.phone);
                    setStep("code");
                  })}
                  className="flex flex-col gap-4"
                  noValidate
                >
                  <Field label={t("auth.phone")} error={phoneForm.formState.errors.phone && t("errors.phone")} hint={t("auth.newNumberNote")}>
                    {(p) => <Input {...p} {...phoneForm.register("phone")} type="tel" inputMode="tel" autoComplete="tel" placeholder={t("auth.phonePlaceholder")} dir="ltr" className="text-start" />}
                  </Field>
                  <Button type="submit" size="lg">
                    {t("auth.sendCode")} <ArrowRight className="flip-rtl" />
                  </Button>
                </motion.form>
              ) : (
                <motion.form
                  key="code"
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.2 }}
                  onSubmit={codeForm.handleSubmit(async (v) => {
                    try {
                      const u = await repo.auth.signInWithPhone(phone, v.code);
                      finish(u.id, u.role, u.name);
                    } catch (e) {
                      if (e instanceof RepoError && e.code === "otp") codeForm.setError("code", { message: "otp" });
                      else throw e;
                    }
                  })}
                  className="flex flex-col gap-4"
                  noValidate
                >
                  <div className="flex items-start gap-3 rounded-md bg-surface p-3.5 text-sm">
                    <MessageSquareText className="mt-0.5 size-5 shrink-0 text-copper" aria-hidden />
                    <div>
                      <p>{t("auth.codeSent", { phone })}</p>
                      {DEMO_MODE && <p className="mt-0.5 font-semibold text-copper-fg">{t("auth.codeHint", { code: DEMO_OTP })}</p>}
                    </div>
                  </div>
                  <Field label={t("auth.code")} error={codeForm.formState.errors.code && t("errors.otp")}>
                    {(p) => (
                      <Input
                        {...p}
                        {...codeForm.register("code")}
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={4}
                        autoFocus
                        dir="ltr"
                        className="num h-14 text-center text-2xl tracking-[0.6em]"
                        placeholder="••••"
                      />
                    )}
                  </Field>
                  <Button type="submit" size="lg" loading={codeForm.formState.isSubmitting}>
                    {t("auth.verify")}
                  </Button>
                  <Button type="button" variant="ghost" onClick={() => setStep("phone")}>
                    <ArrowLeft className="flip-rtl" /> {t("auth.changeNumber")}
                  </Button>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
          )}

          {DEMO_MODE && (
            <section className="mt-10" aria-labelledby="demo-title">
              <div className="flex items-center gap-3">
                <span className="h-px flex-1 bg-line-strong" />
                <h2 id="demo-title" className="text-xs font-semibold tracking-wider text-muted uppercase">
                  {t("auth.demoTitle")}
                </h2>
                <span className="h-px flex-1 bg-line-strong" />
              </div>
              <p className="mt-2 text-center text-sm text-muted">{t("auth.demoBody")}</p>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {(Object.keys(DEMO_USERS) as Role[]).map((role) => {
                  const Icon = ROLE_ICON[role];
                  return (
                    <button
                      key={role}
                      type="button"
                      disabled={!ready || busyRole !== null}
                      onClick={() => demo(role)}
                      data-testid={`demo-${role}`}
                      className="group flex items-center gap-3 rounded-md border border-line-strong bg-raised p-3 text-start transition-[border-color,box-shadow,transform] hover:border-fg hover:shadow-e1 active:translate-y-px disabled:opacity-60"
                    >
                      <span className="grid size-10 shrink-0 place-items-center rounded-md bg-surface text-fg transition-colors group-hover:bg-copper group-hover:text-on-copper">
                        <Icon className="size-5" aria-hidden />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold">{t(`roles.${role}`)}</span>
                        <span className="block truncate text-xs text-muted">{t(DEMO_LABEL[role])}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
