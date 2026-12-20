"use client";

import { useRouter } from "next/navigation";
import { BadgeCheck, Home, LogOut, MapPin, Pencil, Plus, Store, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AREA_NAMES, VEHICLES_UR } from "@/lib/data/areas";
import { useData, useMe, useRepo, useSession } from "@/lib/data/queries";
import { collectorProfile, recyclerByUser } from "@/lib/data/selectors";
import type { Address } from "@/lib/domain/types";
import { useT } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardBody, PageHeader, SectionTitle } from "@/components/ui/card";
import { CategoryLabel } from "@/components/ui/category";
import { Avatar, KeyValue } from "@/components/ui/data-display";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/field";
import { PageSkeleton } from "@/components/ui/states";
import { VerificationChip } from "@/components/ui/status-chip";
import { LanguagePicker, ThemePicker } from "@/components/shell/preferences";

function AddressDialog({ open, onOpenChange, initial }: { open: boolean; onOpenChange: (o: boolean) => void; initial?: Address }) {
  const { t, fmt } = useT();
  const me = useMe();
  const repo = useRepo();
  const [v, setV] = useState({ label: initial?.label ?? "", line: initial?.line ?? "", area: initial?.area ?? me.area, landmark: initial?.landmark ?? "" });
  const [busy, setBusy] = useState(false);
  const valid = v.label.trim().length >= 2 && v.line.trim().length >= 4;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={initial ? t("common.edit") : t("book.newAddress")} closeLabel={t("common.close")}>
        <div className="grid gap-4">
          <Field label={t("book.addressLabel")}>{(p) => <Input {...p} value={v.label} onChange={(e) => setV({ ...v, label: e.target.value })} placeholder={t("book.addressLabelPlaceholder")} />}</Field>
          <Field label={t("book.addressLine")}>{(p) => <Input {...p} value={v.line} onChange={(e) => setV({ ...v, line: e.target.value })} placeholder={t("book.addressLinePlaceholder")} />}</Field>
          <Field label={t("common.area")}>
            {(p) => (
              <Select {...p} value={v.area} onChange={(e) => setV({ ...v, area: e.target.value })}>
                {AREA_NAMES.map((a) => (
                  <option key={a} value={a}>
                    {fmt.area(a)}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label={t("book.landmark")} optional optionalLabel={t("common.optional")}>
            {(p) => <Input {...p} value={v.landmark} onChange={(e) => setV({ ...v, landmark: e.target.value })} placeholder={t("book.landmarkPlaceholder")} />}
          </Field>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            {t("common.cancel")}
          </Button>
          <Button
            disabled={!valid}
            loading={busy}
            onClick={async () => {
              setBusy(true);
              await repo.account.saveAddress(me.id, { id: initial?.id, label: v.label.trim(), line: v.line.trim(), area: v.area, landmark: v.landmark.trim() || undefined });
              setBusy(false);
              toast.success(t("toast.addressSaved"));
              onOpenChange(false);
            }}
          >
            {t("common.save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ProfileView() {
  const me = useMe();
  const repo = useRepo();
  const { signOut } = useSession();
  const router = useRouter();
  const { t, fmt, locale } = useT();
  const [editing, setEditing] = useState<Address | "new" | null>(null);
  const [name, setName] = useState(me.name);
  const extra = useData((db) => ({ collector: collectorProfile(db, me.id), recycler: recyclerByUser(db, me.id) }));
  if (!extra) return <PageSkeleton />;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={t("profile.title")} />
      <div className="flex flex-col gap-6">
        <Card>
          <CardBody className="flex flex-col gap-5">
            <div className="flex items-center gap-4">
              <Avatar name={me.name} tone="copper" className="size-16 text-lg" />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="truncate font-display text-2xl">{me.name}</h2>
                  {extra.collector?.verification === "verified" && <BadgeCheck className="size-5 text-success" aria-label={t("verification.verified")} />}
                </div>
                <p className="text-sm text-muted">
                  {t(`roles.${me.role}`)} · <span dir="ltr">{me.phone}</span>
                </p>
                <p className="text-xs text-muted">{t("profile.memberSince", { date: fmt.date(me.createdAt, "medium") })}</p>
              </div>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <Field label={t("common.name")} className="flex-1">
                {(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} />}
              </Field>
              <Button
                variant="outline"
                disabled={name.trim().length < 2 || name.trim() === me.name}
                onClick={async () => {
                  await repo.account.updateProfile(me.id, { name: name.trim() });
                  toast.success(t("toast.profileSaved"));
                }}
              >
                {t("common.save")}
              </Button>
            </div>
            {me.role === "household" && (
              <div>
                <div className="mb-2 text-sm font-semibold">{t("profile.accountType")}</div>
                <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={t("profile.accountType")}>
                  {(["home", "shop"] as const).map((k) => {
                    const Icon = k === "home" ? Home : Store;
                    return (
                      <button
                        key={k}
                        type="button"
                        role="radio"
                        aria-checked={me.kind === k}
                        onClick={() => repo.account.updateProfile(me.id, { kind: k })}
                        className={cn("flex h-12 items-center justify-center gap-2 rounded-md border text-sm font-semibold", me.kind === k ? "border-fg bg-fg text-bg" : "border-field/50 hover:border-fg")}
                      >
                        <Icon className="size-4" aria-hidden /> {t(`profile.${k}`)}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </CardBody>
        </Card>

        {extra.collector && (
          <Card>
            <CardBody>
              <SectionTitle action={<VerificationChip status={extra.collector.verification} />}>{t("roles.collector")}</SectionTitle>
              <dl className="divide-y divide-line">
                <KeyValue label={t("profile.cnic")}>
                  <span dir="ltr" className="num">{extra.collector.cnicMasked}</span>
                </KeyValue>
                <KeyValue label={t("profile.vehicle")}>{locale === "ur" ? VEHICLES_UR[extra.collector.vehicle] ?? extra.collector.vehicle : extra.collector.vehicle}</KeyValue>
                <KeyValue label={t("profile.serviceAreas")}>{extra.collector.areas.map(fmt.area).join(locale === "ur" ? "، " : ", ")}</KeyValue>
              </dl>
            </CardBody>
          </Card>
        )}

        {extra.recycler && (
          <Card>
            <CardBody>
              <SectionTitle action={<VerificationChip status={extra.recycler.verification} />}>{t("profile.business")}</SectionTitle>
              <dl className="divide-y divide-line">
                <KeyValue label={t("common.name")}>{extra.recycler.name}</KeyValue>
                <KeyValue label={t("pickup.address")}>{extra.recycler.address}</KeyValue>
                <KeyValue label={t("profile.acceptsMaterials")}>
                  <span className="flex flex-wrap justify-end gap-3">
                    {extra.recycler.materials.map((m) => (
                      <CategoryLabel key={m} category={m} />
                    ))}
                  </span>
                </KeyValue>
              </dl>
            </CardBody>
          </Card>
        )}

        {me.role === "household" && (
          <Card>
            <CardBody>
              <SectionTitle
                action={
                  <Button size="sm" variant="ghost" onClick={() => setEditing("new")}>
                    <Plus /> {t("common.add")}
                  </Button>
                }
              >
                {t("profile.addresses")}
              </SectionTitle>
              {me.addresses.length === 0 && <p className="text-sm text-muted">{t("profile.noAddresses")}</p>}
              <ul className="divide-y divide-line">
                {me.addresses.map((a) => (
                  <li key={a.id} className="flex items-start gap-3 py-3">
                    <MapPin className="mt-0.5 size-5 shrink-0 text-copper" aria-hidden />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{a.label}</p>
                      <p className="text-sm text-muted">
                        {a.line}, {fmt.area(a.area)}
                      </p>
                      {a.landmark && <p className="text-xs text-muted">{a.landmark}</p>}
                    </div>
                    <Button size="icon-sm" variant="ghost" onClick={() => setEditing(a)} aria-label={t("common.edit")}>
                      <Pencil />
                    </Button>
                    <Button size="icon-sm" variant="ghost" onClick={() => repo.account.removeAddress(me.id, a.id)} aria-label={t("profile.deleteAddress")}>
                      <Trash2 />
                    </Button>
                  </li>
                ))}
              </ul>
            </CardBody>
          </Card>
        )}

        <Card>
          <CardBody className="flex flex-col gap-5">
            <SectionTitle className="mb-0">{t("profile.preferences")}</SectionTitle>
            <div>
              <div className="mb-2 text-sm font-semibold">{t("common.language")}</div>
              <LanguagePicker />
            </div>
            <div>
              <div className="mb-2 text-sm font-semibold">{t("common.theme")}</div>
              <ThemePicker />
            </div>
          </CardBody>
        </Card>

        <Button
          variant="danger-outline"
          size="lg"
          onClick={() => {
            signOut();
            router.push("/sign-in");
          }}
        >
          <LogOut className="flip-rtl" /> {t("common.signOut")}
        </Button>
      </div>
      {editing && <AddressDialog open onOpenChange={(o) => !o && setEditing(null)} initial={editing === "new" ? undefined : editing} />}
    </div>
  );
}
