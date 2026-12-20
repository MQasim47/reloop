"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Plus, Store, Ticket } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { AREA_NAMES } from "@/lib/data/areas";
import { useData, useRepo } from "@/lib/data/queries";
import type { Business, Coupon } from "@/lib/domain/types";
import { errorMessage } from "@/lib/i18n/errors";
import { useT } from "@/lib/i18n/provider";
import { Button } from "@/components/ui/button";
import { Card, CardBody, PageHeader, SectionTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/controls";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { EmptyState, PageSkeleton } from "@/components/ui/states";
import { Badge } from "@/components/ui/status-chip";

const KINDS = ["food", "grocery", "pharmacy", "services", "education", "retail"] as const;

const couponSchema = z.object({
  businessId: z.string().min(1, "required"),
  titleEn: z.string().trim().min(3, "tooShort").max(60, "tooLong"),
  titleUr: z.string().trim().min(2, "tooShort").max(60, "tooLong"),
  detailEn: z.string().trim().max(160, "tooLong"),
  detailUr: z.string().trim().max(160, "tooLong"),
  costPoints: z.coerce.number<string>().int().min(10, "min").max(100000, "max"),
  stock: z.coerce.number<string>().int().min(0, "min").max(100000, "max"),
  validDays: z.coerce.number<string>().int().min(1, "min").max(365, "max"),
});
type CouponForm = z.input<typeof couponSchema>;

const businessSchema = z.object({
  name: z.string().trim().min(2, "tooShort").max(60, "tooLong"),
  kind: z.enum(KINDS),
  area: z.string().min(1, "required"),
});
type BusinessForm = z.infer<typeof businessSchema>;

function useErr() {
  const { t } = useT();
  return (m?: string, params?: Record<string, number>) => (m ? t(`errors.${m}` as "errors.required", params) : undefined);
}

function CouponDialog({ coupon, businesses, onClose }: { coupon?: Coupon; businesses: Business[]; onClose: () => void }) {
  const repo = useRepo();
  const { t } = useT();
  const err = useErr();
  const form = useForm<CouponForm, unknown, z.output<typeof couponSchema>>({
    resolver: zodResolver(couponSchema),
    defaultValues: {
      businessId: coupon?.businessId ?? businesses[0]?.id ?? "",
      titleEn: coupon?.title.en ?? "",
      titleUr: coupon?.title.ur ?? "",
      detailEn: coupon?.detail.en ?? "",
      detailUr: coupon?.detail.ur ?? "",
      costPoints: String(coupon?.costPoints ?? 300),
      stock: String(coupon?.stock ?? 50),
      validDays: String(coupon?.validDays ?? 30),
    },
  });
  const e = form.formState.errors;
  return (
    <DialogContent title={coupon ? t("common.edit") : t("admin.addCoupon")} closeLabel={t("common.close")} className="sm:max-w-xl">
      <form
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={form.handleSubmit(async (v) => {
          try {
            await repo.admin.saveCoupon({
              id: coupon?.id,
              businessId: v.businessId,
              title: { en: v.titleEn, ur: v.titleUr },
              detail: { en: v.detailEn, ur: v.detailUr },
              costPoints: v.costPoints,
              stock: v.stock,
              validDays: v.validDays,
              active: coupon?.active ?? true,
            });
            toast.success(t("toast.couponSaved"));
            onClose();
          } catch (x) {
            toast.error(errorMessage(t, x));
          }
        })}
      >
        <div className="grid gap-4 overflow-y-auto p-5 sm:grid-cols-2">
          <Field label={t("admin.businessName")} className="sm:col-span-2" error={err(e.businessId?.message)}>
            {(p) => (
              <Select {...p} {...form.register("businessId")}>
                {businesses.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label={t("admin.couponTitleEn")} error={err(e.titleEn?.message)}>
            {(p) => <Input {...p} {...form.register("titleEn")} dir="ltr" data-testid="coupon-title-en" />}
          </Field>
          <Field label={t("admin.couponTitleUr")} error={err(e.titleUr?.message)}>
            {(p) => <Input {...p} {...form.register("titleUr")} dir="rtl" lang="ur" />}
          </Field>
          <Field label={t("admin.couponDetailEn")} optional optionalLabel={t("common.optional")} error={err(e.detailEn?.message)}>
            {(p) => <Textarea {...p} {...form.register("detailEn")} dir="ltr" rows={2} />}
          </Field>
          <Field label={t("admin.couponDetailUr")} optional optionalLabel={t("common.optional")} error={err(e.detailUr?.message)}>
            {(p) => <Textarea {...p} {...form.register("detailUr")} dir="rtl" lang="ur" rows={2} />}
          </Field>
          <div className="grid grid-cols-3 gap-3 sm:col-span-2">
            <Field label={t("admin.cost")} error={err(e.costPoints?.message, { min: 10, max: 100000 })}>
              {(p) => <Input {...p} {...form.register("costPoints")} inputMode="numeric" dir="ltr" className="num" data-testid="coupon-cost" />}
            </Field>
            <Field label={t("admin.stock")} error={err(e.stock?.message, { min: 0, max: 100000 })}>
              {(p) => <Input {...p} {...form.register("stock")} inputMode="numeric" dir="ltr" className="num" />}
            </Field>
            <Field label={t("admin.validDays")} error={err(e.validDays?.message, { min: 1, max: 365 })}>
              {(p) => <Input {...p} {...form.register("validDays")} inputMode="numeric" dir="ltr" className="num" />}
            </Field>
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" loading={form.formState.isSubmitting} data-testid="save-coupon">
            {t("common.save")}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}

function BusinessDialog({ onClose }: { onClose: () => void }) {
  const repo = useRepo();
  const { t, fmt } = useT();
  const err = useErr();
  const form = useForm<BusinessForm>({ resolver: zodResolver(businessSchema), defaultValues: { name: "", kind: "food", area: AREA_NAMES[0] } });
  const e = form.formState.errors;
  return (
    <DialogContent title={t("admin.addBusiness")} closeLabel={t("common.close")}>
      <form
        onSubmit={form.handleSubmit(async (v) => {
          try {
            await repo.admin.addBusiness(v);
            toast.success(t("toast.businessSaved"));
            onClose();
          } catch (x) {
            toast.error(errorMessage(t, x));
          }
        })}
      >
        <div className="flex flex-col gap-4 p-5">
          <Field label={t("admin.businessName")} error={err(e.name?.message)}>
            {(p) => <Input {...p} {...form.register("name")} />}
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("admin.businessKind")}>
              {(p) => (
                <Select {...p} {...form.register("kind")}>
                  {KINDS.map((k) => (
                    <option key={k} value={k}>
                      {t(`rewards.kinds.${k}`)}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label={t("common.area")}>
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
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" loading={form.formState.isSubmitting}>
            {t("common.save")}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}

function ActiveToggle({ coupon }: { coupon: Coupon }) {
  const repo = useRepo();
  const { t, pick } = useT();
  return (
    <Switch
      checked={coupon.active}
      aria-label={`${t("admin.activeLabel")}: ${pick(coupon.title)}`}
      onCheckedChange={async (v) => {
        await repo.admin.setCouponActive(coupon.id, v);
        toast.success(t("toast.saved"));
      }}
    />
  );
}

export default function AdminCoupons() {
  const { t, fmt, pick } = useT();
  const [dialog, setDialog] = useState<{ kind: "coupon"; coupon?: Coupon } | { kind: "business" } | null>(null);
  const data = useData((db) => ({
    coupons: db.coupons,
    businesses: db.businesses,
    redemptions: db.redemptions,
  }));
  if (!data) return <PageSkeleton rows={5} />;
  const business = (id: string) => data.businesses.find((b) => b.id === id);
  const redeemed = (id: string) => data.redemptions.filter((r) => r.couponId === id).length;

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title={t("admin.couponsTitle")}
        description={t("admin.couponsBody")}
        actions={
          <Button onClick={() => setDialog({ kind: "coupon" })} disabled={data.businesses.length === 0} data-testid="add-coupon">
            <Plus className="size-4" aria-hidden />
            {t("admin.addCoupon")}
          </Button>
        }
      />
      <section>
        {data.coupons.length === 0 ? (
          <Card>
            <EmptyState icon={Ticket} title={t("admin.addCoupon")} compact />
          </Card>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {data.coupons.map((c) => (
              <Card key={c.id} className={c.active ? "" : "opacity-70"} data-testid="admin-coupon">
                <CardBody className="flex h-full flex-col gap-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-copper-fg">{business(c.businessId)?.name}</p>
                      <h3 className="mt-0.5 font-semibold">{pick(c.title)}</h3>
                      {pick(c.detail) && <p className="mt-1 text-sm text-muted">{pick(c.detail)}</p>}
                    </div>
                    <ActiveToggle coupon={c} />
                  </div>
                  <div className="mt-auto flex flex-wrap items-center gap-2 text-sm">
                    <Badge tone="copper">
                      <span className="num">{fmt.points(c.costPoints)}</span>
                    </Badge>
                    <Badge tone={c.stock < 10 ? "warning" : "neutral"}>
                      {t("admin.stock")}: <span className="num">{fmt.number(c.stock)}</span>
                    </Badge>
                    <span className="text-muted">{t("admin.redeemedCount", { n: redeemed(c.id) })}</span>
                    <Button variant="ghost" size="icon-sm" className="ms-auto" aria-label={`${t("common.edit")} ${pick(c.title)}`} onClick={() => setDialog({ kind: "coupon", coupon: c })}>
                      <Pencil className="size-4" aria-hidden />
                    </Button>
                  </div>
                </CardBody>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section>
        <SectionTitle
          action={
            <Button variant="outline" size="sm" onClick={() => setDialog({ kind: "business" })}>
              <Plus className="size-4" aria-hidden />
              {t("admin.addBusiness")}
            </Button>
          }
        >
          {t("admin.businesses")}
        </SectionTitle>
        <Card className="divide-y divide-line overflow-hidden">
          {data.businesses.map((b) => (
            <div key={b.id} className="flex items-center gap-3 p-4">
              <span className="grid size-10 place-items-center rounded-md bg-copper-soft text-copper-fg">
                <Store className="size-5" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <div className="font-medium">{b.name}</div>
                <div className="text-sm text-muted">
                  {t(`rewards.kinds.${b.kind}`)} · {fmt.area(b.area)}
                </div>
              </div>
              <span className="text-sm text-muted">{t("admin.couponCount", { n: data.coupons.filter((c) => c.businessId === b.id).length })}</span>
            </div>
          ))}
        </Card>
      </section>

      <Dialog open={dialog !== null} onOpenChange={(o) => !o && setDialog(null)}>
        {dialog?.kind === "coupon" && <CouponDialog key={dialog.coupon?.id ?? "new"} coupon={dialog.coupon} businesses={data.businesses} onClose={() => setDialog(null)} />}
        {dialog?.kind === "business" && <BusinessDialog onClose={() => setDialog(null)} />}
      </Dialog>
    </div>
  );
}
