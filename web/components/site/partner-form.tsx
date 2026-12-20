"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CircleCheck, Send } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useDataReady, useRepo } from "@/lib/data/queries";
import { useT } from "@/lib/i18n/provider";
import { isPakMobile } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";

const schema = z.object({
  name: z.string().trim().min(2, "tooShort").max(80, "tooLong"),
  organisation: z.string().trim().min(2, "tooShort").max(120, "tooLong"),
  type: z.enum(["recycler", "business", "collector", "ngo", "other"]),
  phone: z.string().refine(isPakMobile, "phone"),
  city: z.string().trim().min(2, "tooShort").max(60, "tooLong"),
  message: z.string().trim().min(10, "tooShort").max(1000, "tooLong"),
});
type Values = z.infer<typeof schema>;

export function PartnerForm() {
  const { t } = useT();
  const repo = useRepo();
  const ready = useDataReady();
  const [sent, setSent] = useState(false);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", organisation: "", type: "recycler", phone: "", city: "", message: "" },
  });
  const err = (k: keyof Values) => {
    const m = form.formState.errors[k]?.message;
    return m ? t(`errors.${m}` as "errors.required") : undefined;
  };

  if (sent) {
    return (
      <div role="status" className="flex flex-col items-start gap-4 rounded-xl bg-raised p-8 shadow-e1">
        <span className="grid size-12 place-items-center rounded-full bg-spark text-on-spark">
          <CircleCheck className="size-6" aria-hidden />
        </span>
        <h3 className="font-display text-2xl">{t("site.partner.successTitle")}</h3>
        <p className="text-muted">{t("site.partner.successBody")}</p>
        <Button
          variant="outline"
          onClick={() => {
            form.reset();
            setSent(false);
          }}
        >
          {t("site.partner.another")}
        </Button>
      </div>
    );
  }

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit(async (v) => {
        await repo.public.submitInquiry(v);
        setSent(true);
      })}
      className="grid gap-4 rounded-xl border border-line bg-raised p-6 shadow-e1 sm:grid-cols-2 sm:p-8"
      data-testid="partner-form"
    >
      <Field label={t("site.partner.name")} error={err("name")}>
        {(p) => <Input {...p} {...form.register("name")} autoComplete="name" />}
      </Field>
      <Field label={t("site.partner.organisation")} error={err("organisation")}>
        {(p) => <Input {...p} {...form.register("organisation")} autoComplete="organization" />}
      </Field>
      <Field label={t("site.partner.type")} error={err("type")}>
        {(p) => (
          <Select {...p} {...form.register("type")}>
            <option value="recycler">{t("site.partner.typeRecycler")}</option>
            <option value="business">{t("site.partner.typeBusiness")}</option>
            <option value="collector">{t("site.partner.typeCollector")}</option>
            <option value="ngo">{t("site.partner.typeNgo")}</option>
            <option value="other">{t("site.partner.typeOther")}</option>
          </Select>
        )}
      </Field>
      <Field label={t("site.partner.phone")} error={err("phone")}>
        {(p) => <Input {...p} {...form.register("phone")} type="tel" inputMode="tel" autoComplete="tel" dir="ltr" className="text-start" placeholder="0301 2345678" />}
      </Field>
      <Field label={t("site.partner.city")} error={err("city")} className="sm:col-span-2">
        {(p) => <Input {...p} {...form.register("city")} autoComplete="address-level2" />}
      </Field>
      <Field label={t("site.partner.message")} error={err("message")} className="sm:col-span-2">
        {(p) => <Textarea {...p} {...form.register("message")} rows={4} placeholder={t("site.partner.messagePlaceholder")} />}
      </Field>
      <div className="sm:col-span-2">
        <Button type="submit" size="lg" loading={form.formState.isSubmitting} disabled={!ready} className="w-full sm:w-auto">
          {form.formState.isSubmitting ? t("site.partner.sending") : t("site.partner.submit")} <Send className="flip-rtl" />
        </Button>
      </div>
    </form>
  );
}
