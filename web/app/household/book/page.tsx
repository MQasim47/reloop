"use client";

import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, Camera, Check, MapPin, Minus, Plus, X } from "lucide-react";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { PRODUCT } from "@/lib/config";
import { AREA_NAMES } from "@/lib/data/areas";
import { useData, useMe, useRepo } from "@/lib/data/queries";
import { pointsForItems } from "@/lib/domain/points";
import { rateFor, WEIGHT_LIMITS } from "@/lib/domain/rates";
import type { Address, CategoryId, Pickup, TimeWindow } from "@/lib/domain/types";
import { CATEGORY_IDS } from "@/lib/domain/types";
import { errorMessage } from "@/lib/i18n/errors";
import { useT } from "@/lib/i18n/provider";
import { cn, dayKey, fileToThumbnail, parseDayKey } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardBody, PageHeader } from "@/components/ui/card";
import { CategoryIcon, CategoryTile } from "@/components/ui/category";
import { ChoiceChip } from "@/components/ui/controls";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { LoopCenter, LoopTracker } from "@/components/ui/loop-tracker";
import { PageSkeleton } from "@/components/ui/states";
import { useSlotLabel } from "@/components/pickup/parts";

const WINDOWS: TimeWindow[] = ["morning", "afternoon", "evening"];
const WINDOW_END: Record<TimeWindow, number> = { morning: 12, afternoon: 16, evening: 19 };

function roundHalf(n: number) {
  return Math.round(n * 2) / 2;
}

function KgStepper({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) {
  const { t } = useT();
  const step = value < 5 ? 0.5 : 1;
  return (
    <div className="flex items-center gap-2" dir="ltr">
      <button
        type="button"
        onClick={() => onChange(Math.max(0.5, roundHalf(value - step)))}
        className="grid size-11 place-items-center rounded-full border border-field/60 transition-colors hover:border-fg disabled:opacity-40"
        disabled={value <= 0.5}
        aria-label={`− ${label}`}
      >
        <Minus className="size-4" />
      </button>
      <label className="relative">
        <span className="sr-only">{label}</span>
        <input
          type="number"
          inputMode="decimal"
          min={0.5}
          max={WEIGHT_LIMITS.maxKg}
          step={0.5}
          value={value}
          onChange={(e) => {
            const v = Number(e.target.value);
            if (Number.isFinite(v)) onChange(Math.min(WEIGHT_LIMITS.maxKg, Math.max(0, v)));
          }}
          className="num h-11 w-20 rounded-md border border-field/60 bg-raised pe-8 text-center text-lg focus:border-copper focus:outline-none"
        />
        <span className="pointer-events-none absolute end-2.5 top-1/2 -translate-y-1/2 text-xs text-muted">{t("common.kg")}</span>
      </label>
      <button
        type="button"
        onClick={() => onChange(Math.min(WEIGHT_LIMITS.maxKg, roundHalf(value + step)))}
        className="grid size-11 place-items-center rounded-full border border-field/60 transition-colors hover:border-fg"
        aria-label={`+ ${label}`}
      >
        <Plus className="size-4" />
      </button>
    </div>
  );
}

const addressSchema = z.object({
  label: z.string().trim().min(2, "tooShort").max(30, "tooLong"),
  line: z.string().trim().min(4, "tooShort").max(120, "tooLong"),
  area: z.string().min(1, "required"),
  landmark: z.string().trim().max(80, "tooLong").optional(),
});

function NewAddressForm({ onSaved, onCancel }: { onSaved: (a: Address) => void; onCancel: () => void }) {
  const { t, fmt } = useT();
  const me = useMe();
  const repo = useRepo();
  const form = useForm<z.infer<typeof addressSchema>>({
    resolver: zodResolver(addressSchema),
    defaultValues: { label: "", line: "", area: me.area, landmark: "" },
  });
  const err = (k: keyof z.infer<typeof addressSchema>) => {
    const m = form.formState.errors[k]?.message;
    return m ? t(`errors.${m}` as "errors.required") : undefined;
  };
  return (
    <div className="grid gap-4 rounded-lg border border-line-strong bg-raised p-4 sm:grid-cols-2">
      <Field label={t("book.addressLabel")} error={err("label")}>
        {(p) => <Input {...p} {...form.register("label")} placeholder={t("book.addressLabelPlaceholder")} />}
      </Field>
      <Field label={t("common.area")} error={err("area")}>
        {(p) => (
          <Select {...p} {...form.register("area")}>
            {AREA_NAMES.map((a) => (
              <option key={a} value={a}>
                {fmt.area(a)}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label={t("book.addressLine")} error={err("line")} className="sm:col-span-2">
        {(p) => <Input {...p} {...form.register("line")} placeholder={t("book.addressLinePlaceholder")} autoComplete="street-address" />}
      </Field>
      <Field label={t("book.landmark")} optional optionalLabel={t("common.optional")} error={err("landmark")} className="sm:col-span-2">
        {(p) => <Input {...p} {...form.register("landmark")} placeholder={t("book.landmarkPlaceholder")} />}
      </Field>
      <div className="flex gap-2 sm:col-span-2">
        <Button
          type="button"
          loading={form.formState.isSubmitting}
          onClick={form.handleSubmit(async (v) => {
            const saved = await repo.account.saveAddress(me.id, { ...v, landmark: v.landmark || undefined });
            toast.success(t("toast.addressSaved"));
            onSaved(saved);
          })}
        >
          {t("common.save")}
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          {t("common.cancel")}
        </Button>
      </div>
    </div>
  );
}

export default function BookPickupPage() {
  const me = useMe();
  const repo = useRepo();
  const { t, fmt, locale } = useT();
  const slotLabel = useSlotLabel();
  const reduce = useReducedMotion();
  const rates = useData((db) => db.rates);
  const [step, setStep] = useState(0);
  const [dirn, setDirn] = useState(1);
  const [items, setItems] = useState<Partial<Record<CategoryId, number>>>({});
  const [addressId, setAddressId] = useState<string | undefined>(me.addresses[0]?.id);
  const [addingAddress, setAddingAddress] = useState(me.addresses.length === 0);
  const [date, setDate] = useState<string>(() => dayKey(new Date().getHours() >= 17 ? 1 : 0));
  const [window, setWindow] = useState<TimeWindow | undefined>();
  const [photo, setPhoto] = useState<string | undefined>();
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [booked, setBooked] = useState<Pickup | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!rates) return <PageSkeleton />;

  const selected = CATEGORY_IDS.filter((c) => items[c] !== undefined);
  const address = me.addresses.find((a) => a.id === addressId);
  const days = Array.from({ length: 6 }, (_, i) => dayKey(i));
  const now = new Date();
  const windowPast = (w: TimeWindow) => date === dayKey(0) && now.getHours() >= WINDOW_END[w] - 1;
  const estItems = selected.map((c) => ({ category: c, estimatedKg: items[c]!, actualKg: items[c]!, ratePkr: rateFor(rates, c).householdRatePkr }));
  const estCash = estItems.reduce((s, i) => s + i.estimatedKg * i.ratePkr, 0);
  const estPoints = pointsForItems(estItems, rates);
  const steps = [t("book.stepMaterials"), t("book.stepWhen"), t("book.stepReview")];

  const go = (next: number) => {
    setError(null);
    if (next > step) {
      if (step === 0 && selected.length === 0) return setError(t("errors.noItems"));
      if (step === 1 && !address) return setError(t("errors.noAddress"));
      if (step === 1 && (!window || windowPast(window))) return setError(t("errors.noSlot"));
    }
    setDirn(next > step ? 1 : -1);
    setStep(next);
    if (typeof globalThis.scrollTo === "function") globalThis.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  };

  const submit = async () => {
    if (!address || !window) return;
    setSubmitting(true);
    try {
      const p = await repo.pickups.book({
        householdId: me.id,
        address,
        slot: { date, window },
        items: selected.map((c) => ({ category: c, estimatedKg: items[c]! })),
        notes: notes.trim() || undefined,
        photo,
      });
      toast.success(t("toast.booked", { code: p.code }));
      setBooked(p);
    } catch (e) {
      toast.error(errorMessage(t, e));
    } finally {
      setSubmitting(false);
    }
  };

  if (booked) {
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center py-6 text-center" data-testid="booked">
        <div className="w-[240px]">
          <LoopTracker pickup={booked} size="md">
            <LoopCenter pickup={booked} primary={<span className="num" dir="ltr" data-testid="booked-code">{booked.code}</span>} />
          </LoopTracker>
        </div>
        <h1 className="mt-8 font-display text-3xl font-medium">{t("book.successTitle")}</h1>
        <p className="mt-2 text-muted">{t("book.successBody", { area: fmt.area(booked.address.area) })}</p>
        <p className="mt-4 rounded-full bg-surface px-4 py-2 text-sm font-semibold">{slotLabel(booked.slot)}</p>
        <div className="mt-8 flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
          <Button asChild size="lg" data-testid="track-pickup">
            <Link href={`/household/pickups/${booked.id}`}>
              {t("book.viewPickup")} <ArrowRight className="flip-rtl" />
            </Link>
          </Button>
          <Button asChild size="lg" variant="ghost">
            <Link href="/household">{t("nav.household.home")}</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={t("book.title")} />

      {/* Progress */}
      <ol className="mb-8 grid grid-cols-3 gap-2" aria-label={t("book.title")}>
        {steps.map((label, i) => (
          <li key={label} className="flex flex-col gap-2" aria-current={i === step ? "step" : undefined}>
            <span className={cn("h-1.5 rounded-full transition-colors duration-300", i <= step ? "bg-copper" : "bg-line-strong")} />
            <span className={cn("flex items-center gap-1.5 text-xs font-semibold sm:text-sm", i === step ? "text-fg" : "text-muted")}>
              {i < step ? <Check className="size-3.5 text-success" strokeWidth={3} aria-hidden /> : <span className="num">{i + 1}</span>}
              {label}
            </span>
          </li>
        ))}
      </ol>

      <AnimatePresence mode="wait" custom={dirn} initial={false}>
        <motion.div
          key={step}
          custom={dirn}
          initial={reduce ? { opacity: 0 } : { opacity: 0, x: (locale === "ur" ? -1 : 1) * dirn * 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, x: (locale === "ur" ? 1 : -1) * dirn * 24 }}
          transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
        >
          {step === 0 && (
            <section>
              <h2 className="font-display text-2xl font-medium">{t("book.materialsTitle")}</h2>
              <p className="mt-1 text-muted">{t("book.materialsBody")}</p>
              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {CATEGORY_IDS.map((c) => (
                  <CategoryTile
                    key={c}
                    category={c}
                    selected={items[c] !== undefined}
                    data-testid={`cat-${c}`}
                    onClick={() =>
                      setItems((prev) => {
                        const next = { ...prev };
                        if (next[c] === undefined) next[c] = c === "ewaste" ? 1 : c === "paper" ? 5 : 3;
                        else delete next[c];
                        return next;
                      })
                    }
                  />
                ))}
              </div>
              {selected.length > 0 && (
                <Card className="mt-6">
                  <CardBody className="flex flex-col gap-1 p-4 sm:p-5">
                    <div className="mb-2 flex items-baseline justify-between">
                      <h3 className="font-semibold">{t("book.estimateLabel")}</h3>
                      <span className="text-xs text-muted">{t("book.selected", { n: selected.length })}</span>
                    </div>
                    {selected.map((c) => (
                      <div key={c} className="flex items-center justify-between gap-3 border-t border-line py-3 first:border-0">
                        <span className="flex min-w-0 items-center gap-3">
                          <CategoryIcon category={c} size="sm" />
                          <span className="truncate text-sm font-medium">{fmt.category(c)}</span>
                        </span>
                        <KgStepper value={items[c]!} label={fmt.category(c)} onChange={(v) => setItems((p) => ({ ...p, [c]: v }))} />
                      </div>
                    ))}
                    <p className="mt-2 text-[13px] text-muted">{t("book.estimateHint")}</p>
                  </CardBody>
                </Card>
              )}
            </section>
          )}

          {step === 1 && (
            <section className="flex flex-col gap-8">
              <div>
                <h2 className="font-display text-2xl font-medium">{t("book.whereTitle")}</h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label={t("book.whereTitle")}>
                  {me.addresses.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      role="radio"
                      aria-checked={addressId === a.id}
                      onClick={() => setAddressId(a.id)}
                      className={cn(
                        "flex items-start gap-3 rounded-lg border p-4 text-start transition-colors",
                        addressId === a.id ? "border-fg bg-raised shadow-e1" : "border-line-strong hover:border-field",
                      )}
                    >
                      <MapPin className={cn("mt-0.5 size-5 shrink-0", addressId === a.id ? "text-copper" : "text-muted")} aria-hidden />
                      <span className="min-w-0">
                        <span className="block font-semibold">{a.label}</span>
                        <span className="block text-sm text-muted">
                          {a.line}, {fmt.area(a.area)}
                        </span>
                        {a.landmark && <span className="block text-xs text-muted">{a.landmark}</span>}
                      </span>
                    </button>
                  ))}
                </div>
                <div className="mt-3">
                  {addingAddress ? (
                    <NewAddressForm
                      onSaved={(a) => {
                        setAddressId(a.id);
                        setAddingAddress(false);
                      }}
                      onCancel={() => setAddingAddress(false)}
                    />
                  ) : (
                    <Button variant="ghost" onClick={() => setAddingAddress(true)}>
                      <Plus /> {t("book.addAddress")}
                    </Button>
                  )}
                </div>
              </div>

              <div>
                <h2 className="font-display text-2xl font-medium">{t("book.whenTitle")}</h2>
                <h3 className="mt-4 mb-2 text-sm font-semibold">{t("book.day")}</h3>
                <div className="scrollbar-none -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
                  {days.map((d, i) => (
                    <ChoiceChip key={d} selected={date === d} onClick={() => setDate(d)} className="min-w-[84px] flex-col gap-0 py-2" data-testid={`day-${i}`}>
                      <span className="text-[11px] font-medium opacity-75">{i === 0 ? t("common.today") : i === 1 ? t("common.tomorrow") : fmt.date(parseDayKey(d), "day").split(",")[0]}</span>
                      <span className="num text-base">{fmt.date(parseDayKey(d), "short")}</span>
                    </ChoiceChip>
                  ))}
                </div>
                <h3 className="mt-5 mb-2 text-sm font-semibold">{t("book.window")}</h3>
                <div className="grid grid-cols-3 gap-2">
                  {WINDOWS.map((w) => (
                    <ChoiceChip key={w} selected={window === w} disabled={windowPast(w)} onClick={() => setWindow(w)} className="flex-col gap-0 py-2 disabled:opacity-40" data-testid={`window-${w}`}>
                      <span>{t(`windows.${w}`)}</span>
                      <span className="text-[11px] font-medium opacity-75">{t(`windows.${w}Time`)}</span>
                    </ChoiceChip>
                  ))}
                </div>
              </div>

              <div className="grid gap-6 sm:grid-cols-2">
                <div>
                  <h3 className="mb-1 text-sm font-semibold">
                    {t("book.photo")} <span className="font-normal text-muted">· {t("common.optional")}</span>
                  </h3>
                  <p className="mb-3 text-[13px] text-muted">{t("book.photoHint")}</p>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="sr-only"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      if (f.size > 8 * 1024 * 1024) return setError(t("errors.photoTooBig"));
                      setPhoto(await fileToThumbnail(f));
                    }}
                  />
                  {photo ? (
                    <div className="relative w-fit">
                      {/* eslint-disable-next-line @next/next/no-img-element -- local data URL */}
                      <img src={photo} alt={t("pickup.photoAlt")} className="h-32 rounded-md object-cover" />
                      <button type="button" onClick={() => setPhoto(undefined)} className="absolute -end-2 -top-2 grid size-7 place-items-center rounded-full bg-ink text-bone" aria-label={t("common.remove")}>
                        <X className="size-4" />
                      </button>
                    </div>
                  ) : (
                    <Button type="button" variant="outline" onClick={() => fileRef.current?.click()}>
                      <Camera /> {t("book.addPhoto")}
                    </Button>
                  )}
                </div>
                <Field label={t("book.notes")} optional optionalLabel={t("common.optional")}>
                  {(p) => <Textarea {...p} value={notes} onChange={(e) => setNotes(e.target.value.slice(0, 300))} placeholder={t("book.notesPlaceholder")} rows={3} />}
                </Field>
              </div>
            </section>
          )}

          {step === 2 && address && window && (
            <section>
              <h2 className="font-display text-2xl font-medium">{t("book.reviewTitle")}</h2>
              <Card className="mt-5">
                <CardBody className="flex flex-col gap-5">
                  <div>
                    <h3 className="mb-2 text-xs font-semibold tracking-wider text-muted uppercase">{t("common.materials")}</h3>
                    {selected.map((c) => (
                      <div key={c} className="flex items-center justify-between border-b border-line py-2.5 last:border-0">
                        <span className="flex items-center gap-2.5 text-sm font-medium">
                          <CategoryIcon category={c} size="sm" /> {fmt.category(c)}
                        </span>
                        <span className="num" dir="ltr">~{fmt.kg(items[c]!)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
                    <div>
                      <h3 className="mb-1 text-xs font-semibold tracking-wider text-muted uppercase">{t("common.where")}</h3>
                      <p className="text-sm font-medium">{address.label}</p>
                      <p className="text-sm text-muted">
                        {address.line}, {fmt.area(address.area)}
                      </p>
                    </div>
                    <div>
                      <h3 className="mb-1 text-xs font-semibold tracking-wider text-muted uppercase">{t("common.when")}</h3>
                      <p className="text-sm font-medium">{slotLabel({ date, window })}</p>
                    </div>
                  </div>
                  {(notes || photo) && (
                    <div className="flex items-start gap-4 border-t border-line pt-5">
                      {/* eslint-disable-next-line @next/next/no-img-element -- local data URL */}
                      {photo && <img src={photo} alt={t("pickup.photoAlt")} className="size-16 rounded-md object-cover" />}
                      {notes && <p className="text-sm text-muted">“{notes}”</p>}
                    </div>
                  )}
                </CardBody>
              </Card>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg bg-surface p-5">
                  <div className="text-[13px] font-semibold text-muted">{t("book.estValue")}</div>
                  <div className="num mt-1 text-3xl" dir="ltr">
                    {fmt.pkr(estCash * 0.85)} – {fmt.number(Math.round(estCash * 1.15))}
                  </div>
                  <p className="mt-1 text-xs text-muted">{t("book.estValueNote")}</p>
                </div>
                <div className="rounded-lg bg-surface p-5">
                  <div className="text-[13px] font-semibold text-muted">{t("book.estPoints")}</div>
                  <div className="num mt-1 text-3xl" dir="ltr">~{fmt.number(estPoints)}</div>
                  <p className="mt-1 text-xs text-muted">{t("book.estPointsNote")}</p>
                </div>
              </div>
              <p className="mt-4 text-xs text-muted">{t("book.ratesToday", { city: PRODUCT.pilotCity[locale] })}: {selected.map((c) => `${fmt.category(c)} ${fmt.pkr(rateFor(rates, c).householdRatePkr)}/${t("common.kg")}`).join(" · ")}</p>
            </section>
          )}
        </motion.div>
      </AnimatePresence>

      {error && (
        <p role="alert" className="mt-6 rounded-md bg-danger-soft px-4 py-3 text-sm font-medium text-danger">
          {error}
        </p>
      )}

      {/* Nav */}
      <div className="sticky bottom-[calc(72px+env(safe-area-inset-bottom))] z-20 mt-8 flex gap-3 border-t border-line bg-bg/95 py-4 backdrop-blur lg:bottom-0">
        {step > 0 && (
          <Button variant="outline" size="lg" onClick={() => go(step - 1)}>
            <ArrowLeft className="flip-rtl" /> {t("common.back")}
          </Button>
        )}
        <div className="flex-1" />
        {step < 2 ? (
          <Button size="lg" onClick={() => go(step + 1)} data-testid="wizard-next">
            {t("common.continue")} <ArrowRight className="flip-rtl" />
          </Button>
        ) : (
          <Button size="lg" onClick={submit} loading={submitting} data-testid="book-submit">
            {submitting ? t("book.submitting") : t("book.submit")}
          </Button>
        )}
      </div>
    </div>
  );
}
