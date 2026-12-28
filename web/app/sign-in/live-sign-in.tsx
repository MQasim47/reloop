"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Handshake, House, LogOut, MailCheck, Truck } from "lucide-react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { AREA_NAMES, areaLabel, VEHICLES, VEHICLES_UR } from "@/lib/data/areas";
import { RepoError } from "@/lib/data/repository";
import { useSession } from "@/lib/data/queries";
import type { Role } from "@/lib/domain/types";
import { errorMessage } from "@/lib/i18n/errors";
import { useT } from "@/lib/i18n/provider";
import { authStatus, completeProfile, sendEmailCode, signInWithPassword, verifyEmailCode } from "@/lib/server/auth-actions";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ChoiceChip, Segmented } from "@/components/ui/controls";
import { Field, Input, Select } from "@/components/ui/field";
import { PageSkeleton } from "@/components/ui/states";

/**
 * Live-mode sign-in: email one-time code (6 digits) or email + password. A new account
 * then completes its profile (name, phone, role). Recyclers, partners and admins are
 * created by an admin. The server sets the session cookie; we then reload into the app.
 */

type Step = "checking" | "email" | "code" | "profile" | "partner";

function safeNext(next: string | undefined, home: string): string {
  const role = home.split("/")[1];
  return next && role && next.startsWith(`/${role}`) ? next : home;
}

const slide = {
  initial: { opacity: 0, x: 12 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -12 },
  transition: { duration: 0.2 },
};

export function LiveSignIn({ next }: { next?: string }) {
  const { t } = useT();
  const [step, setStep] = useState<Step>("checking");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const say = (code: string) => setError(errorMessage(t, new RepoError(code)));

  /** After any successful sign-in: go to the app, or to the profile step. */
  const proceed = (target: string) => {
    if (target === "profile") return setStep("profile");
    if (target === "partner") return setStep("partner");
    window.location.assign(safeNext(next, target));
  };

  useEffect(() => {
    let cancelled = false;
    void authStatus().then((s) => {
      if (cancelled) return;
      if (s.signedIn && s.next) {
        setEmail(s.email);
        if (s.next === "profile" || s.next === "partner") setStep(s.next);
        else window.location.assign(safeNext(next, s.next));
      } else setStep("email");
    }).catch(() => {
      if (!cancelled) setStep("email");
    });
    return () => {
      cancelled = true;
    };
  }, [next]);

  const run = async (fn: () => Promise<void>) => {
    setError(null);
    setBusy(true);
    try {
      await fn();
    } catch {
      say("server_error");
    } finally {
      setBusy(false);
    }
  };

  if (step === "checking") return <PageSkeleton rows={2} />;

  return (
    <div className="mt-8">
      <AnimatePresence mode="wait" initial={false}>
        {step === "email" && <EmailStep key="email" email={email} setEmail={setEmail} busy={busy} error={error} run={run} say={say} onCodeSent={() => setStep("code")} onSignedIn={proceed} />}
        {step === "code" && (
          <CodeStep
            key="code"
            email={email}
            busy={busy}
            error={error}
            run={run}
            say={say}
            onBack={() => {
              setError(null);
              setStep("email");
            }}
            onSignedIn={proceed}
          />
        )}
        {step === "profile" && <ProfileStep key="profile" email={email} onDone={proceed} />}
        {step === "partner" && <PartnerStep key="partner" />}
      </AnimatePresence>
    </div>
  );
}

interface StepProps {
  busy: boolean;
  error: string | null;
  run: (fn: () => Promise<void>) => Promise<void>;
  say: (code: string) => void;
}

function ErrorLine({ error }: { error: string | null }) {
  return error ? (
    <p role="alert" className="text-sm font-medium text-danger">
      {error}
    </p>
  ) : null;
}

function EmailStep({
  email,
  setEmail,
  busy,
  error,
  run,
  say,
  onCodeSent,
  onSignedIn,
}: StepProps & { email: string; setEmail: (v: string) => void; onCodeSent: () => void; onSignedIn: (next: string) => void }) {
  const { t } = useT();
  const [method, setMethod] = useState<"code" | "password">("code");
  const [password, setPassword] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void run(async () => {
      if (method === "code") {
        const r = await sendEmailCode(email);
        if (r.ok) onCodeSent();
        else say(r.code);
      } else {
        const r = await signInWithPassword(email, password);
        if (r.ok) onSignedIn(r.next);
        else say(r.code);
      }
    });
  };

  return (
    <motion.form {...slide} onSubmit={submit} className="flex flex-col gap-4" noValidate data-testid="live-email-step">
      <Segmented
        label={t("common.signIn")}
        value={method}
        onChange={setMethod}
        options={[
          { value: "code", label: t("live.methodCode") },
          { value: "password", label: t("live.methodPassword") },
        ]}
      />
      <Field label={t("live.email")} hint={method === "code" ? t("live.newHere") : undefined}>
        {(p) => (
          <Input {...p} type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t("live.emailPlaceholder")} dir="ltr" className="text-start" required />
        )}
      </Field>
      {method === "password" && (
        <Field label={t("live.password")} hint={t("live.forgotHint")}>
          {(p) => <Input {...p} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} dir="ltr" required />}
        </Field>
      )}
      <ErrorLine error={error} />
      <Button type="submit" size="lg" loading={busy}>
        {method === "code" ? t("live.sendEmailCode") : t("live.signIn")} <ArrowRight className="flip-rtl" />
      </Button>
      <p className="text-center text-xs text-muted">{t("live.otherRoles")}</p>
    </motion.form>
  );
}

function CodeStep({ email, busy, error, run, say, onBack, onSignedIn }: StepProps & { email: string; onBack: () => void; onSignedIn: (next: string) => void }) {
  const { t } = useT();
  const [code, setCode] = useState("");

  return (
    <motion.form
      {...slide}
      onSubmit={(e) => {
        e.preventDefault();
        void run(async () => {
          const r = await verifyEmailCode(email, code.trim());
          if (r.ok) onSignedIn(r.next);
          else say(r.code);
        });
      }}
      className="flex flex-col gap-4"
      noValidate
    >
      <div className="flex items-start gap-3 rounded-md bg-surface p-3.5 text-sm">
        <MailCheck className="mt-0.5 size-5 shrink-0 text-copper" aria-hidden />
        <p>{t("live.codeSentEmail", { email })}</p>
      </div>
      <Field label={t("live.code")}>
        {(p) => (
          <Input
            {...p}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            autoFocus
            dir="ltr"
            className="num h-14 text-center text-2xl tracking-[0.5em]"
            placeholder="••••••"
          />
        )}
      </Field>
      <ErrorLine error={error} />
      <Button type="submit" size="lg" loading={busy} disabled={code.length !== 6}>
        {t("auth.verify")}
      </Button>
      <div className="flex items-center justify-between gap-2">
        <Button type="button" variant="ghost" onClick={onBack}>
          <ArrowLeft className="flip-rtl" /> {t("live.changeEmail")}
        </Button>
        <Button
          type="button"
          variant="ghost"
          disabled={busy}
          onClick={() =>
            void run(async () => {
              const r = await sendEmailCode(email);
              if (r.ok) toast.success(t("live.resent"));
              else say(r.code);
            })
          }
        >
          {t("live.resend")}
        </Button>
      </div>
    </motion.form>
  );
}

function RoleCard({ selected, icon, title, hint, onClick }: { selected: boolean; icon: ReactNode; title: string; hint: string; onClick: () => void }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      className={cn(
        "flex items-center gap-3 rounded-md border p-3 text-start transition-[border-color,box-shadow]",
        selected ? "border-fg bg-raised shadow-e1" : "border-line-strong bg-raised hover:border-fg/70",
      )}
    >
      <span className={cn("grid size-10 shrink-0 place-items-center rounded-md", selected ? "bg-copper text-on-copper" : "bg-surface text-fg")}>{icon}</span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold">{title}</span>
        <span className="block text-xs text-muted">{hint}</span>
      </span>
    </button>
  );
}

function ProfileStep({ email, onDone }: { email: string; onDone: (next: string) => void }) {
  const { t, locale } = useT();
  const [role, setRole] = useState<Extract<Role, "household" | "collector">>("household");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [area, setArea] = useState<string>("");
  const [kind, setKind] = useState<"home" | "shop">("home");
  const [vehicle, setVehicle] = useState<string>(VEHICLES[0]);
  const [serviceAreas, setServiceAreas] = useState<string[]>([]);
  const [cnic, setCnic] = useState("");
  const [years, setYears] = useState("0");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const common = { name, phone, area, ...(password ? { password } : {}) };
      const r = await completeProfile(
        role === "household"
          ? { role, ...common, kind }
          : { role, ...common, vehicle: vehicle as (typeof VEHICLES)[number], serviceAreas: serviceAreas.length ? serviceAreas : area ? [area] : [], cnic, years: Number(years) || 0 },
      );
      if (r.ok) onDone(r.next);
      else setError(errorMessage(t, new RepoError(r.code)));
    } catch {
      setError(errorMessage(t, new RepoError("server_error")));
    } finally {
      setBusy(false);
    }
  };

  return (
    <motion.form {...slide} onSubmit={submit} className="flex flex-col gap-4" noValidate data-testid="live-profile-step">
      <div>
        <h2 className="font-display text-2xl font-medium">{t("live.profileTitle")}</h2>
        <p className="mt-1 text-sm text-muted">{t("live.profileBody")}</p>
        {email && (
          <p className="mt-1 text-xs text-muted" dir="ltr">
            {email}
          </p>
        )}
      </div>

      <div role="radiogroup" aria-label={t("live.role")} className="grid gap-2 sm:grid-cols-2">
        <RoleCard selected={role === "household"} icon={<House className="size-5" aria-hidden />} title={t("live.roleHousehold")} hint={t("live.roleHouseholdHint")} onClick={() => setRole("household")} />
        <RoleCard selected={role === "collector"} icon={<Truck className="size-5" aria-hidden />} title={t("live.roleCollector")} hint={t("live.roleCollectorHint")} onClick={() => setRole("collector")} />
      </div>

      <Field label={t("live.name")}>{(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />}</Field>
      <Field label={t("live.phone")} hint={t("live.phoneHint")}>
        {(p) => <Input {...p} value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="tel" autoComplete="tel" placeholder={t("auth.phonePlaceholder")} dir="ltr" className="text-start" />}
      </Field>
      <Field label={t("live.area")}>
        {(p) => (
          <Select {...p} value={area} onChange={(e) => setArea(e.target.value)}>
            <option value="" disabled>
              —
            </option>
            {AREA_NAMES.map((a) => (
              <option key={a} value={a}>
                {areaLabel(a, locale)}
              </option>
            ))}
          </Select>
        )}
      </Field>

      {role === "household" ? (
        <Segmented
          label={t("profile.accountType")}
          value={kind}
          onChange={setKind}
          options={[
            { value: "home", label: t("profile.home") },
            { value: "shop", label: t("profile.shop") },
          ]}
        />
      ) : (
        <>
          <Field label={t("live.vehicle")}>
            {(p) => (
              <Select {...p} value={vehicle} onChange={(e) => setVehicle(e.target.value)}>
                {VEHICLES.map((v) => (
                  <option key={v} value={v}>
                    {locale === "ur" ? VEHICLES_UR[v] : v}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1.5 text-sm font-semibold">{t("live.serviceAreas")}</legend>
            <div className="flex flex-wrap gap-2">
              {AREA_NAMES.map((a) => (
                <ChoiceChip key={a} selected={serviceAreas.includes(a)} onClick={() => setServiceAreas((xs) => (xs.includes(a) ? xs.filter((x) => x !== a) : [...xs, a]))}>
                  {areaLabel(a, locale)}
                </ChoiceChip>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
            <Field label={t("live.cnic")} hint={t("live.cnicHint")}>
              {(p) => <Input {...p} value={cnic} onChange={(e) => setCnic(e.target.value)} inputMode="numeric" placeholder="45102-1234567-3" dir="ltr" className="num text-start" />}
            </Field>
            <Field label={t("live.years")}>
              {(p) => <Input {...p} value={years} onChange={(e) => setYears(e.target.value.replace(/\D/g, "").slice(0, 2))} inputMode="numeric" dir="ltr" className="num" />}
            </Field>
          </div>
        </>
      )}

      <Field label={t("live.passwordOptional")} hint={t("live.passwordOptionalHint")} optional optionalLabel={t("common.optional")}>
        {(p) => <Input {...p} type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} dir="ltr" />}
      </Field>

      <ErrorLine error={error} />
      <Button type="submit" size="lg" loading={busy}>
        {t("live.createAccount")} <ArrowRight className="flip-rtl" />
      </Button>
    </motion.form>
  );
}

function PartnerStep() {
  const { t } = useT();
  const { signOut } = useSession();
  return (
    <motion.div {...slide} className="flex flex-col items-center gap-3 rounded-lg border border-line bg-raised p-6 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-surface">
        <Handshake className="size-6 text-copper" aria-hidden />
      </span>
      <h2 className="font-display text-xl font-medium">{t("live.partnerReadyTitle")}</h2>
      <p className="text-sm text-muted">{t("live.partnerReadyBody")}</p>
      <Button variant="outline" onClick={signOut}>
        <LogOut className="flip-rtl" /> {t("common.signOut")}
      </Button>
    </motion.div>
  );
}
