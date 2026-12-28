"use client";

import { UserPlus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { AREA_NAMES, areaLabel } from "@/lib/data/areas";
import { useDataMode, useRepo } from "@/lib/data/queries";
import type { CreateAccountInput } from "@/lib/data/repository";
import { CATEGORY_IDS, type CategoryId } from "@/lib/domain/types";
import { errorMessage } from "@/lib/i18n/errors";
import { useT } from "@/lib/i18n/provider";
import { Button } from "@/components/ui/button";
import { ChoiceChip, Segmented } from "@/components/ui/controls";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/field";

type NewRole = CreateAccountInput["role"];

/**
 * Live mode: an admin creates the accounts people cannot sign up for themselves
 * (recyclers, partner businesses, admins). They then sign in with an email code.
 */
export function CreateAccountButton() {
  const { live } = useDataMode();
  const { t, fmt, locale } = useT();
  const repo = useRepo();
  const [open, setOpen] = useState(false);
  const [role, setRole] = useState<NewRole>("recycler");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [area, setArea] = useState<string>(AREA_NAMES[0]);
  const [org, setOrg] = useState("");
  const [address, setAddress] = useState("");
  const [materials, setMaterials] = useState<CategoryId[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!live) return null;

  const reset = () => {
    setEmail("");
    setName("");
    setPhone("");
    setOrg("");
    setAddress("");
    setMaterials([]);
    setError(null);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await repo.admin.createAccount({
        email,
        name,
        phone,
        role,
        area,
        ...(role === "recycler" ? { recycler: { name: org || name, materials, address: address || area } } : {}),
      });
      toast.success(t("live.accountCreated", { email }));
      reset();
      setOpen(false);
    } catch (err) {
      setError(errorMessage(t, err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button onClick={() => setOpen(true)} data-testid="add-account">
        <UserPlus className="size-4" aria-hidden /> {t("live.addAccount")}
      </Button>
      <DialogContent title={t("live.addAccountTitle")} description={t("live.addAccountBody")} closeLabel={t("common.close")}>
        <form onSubmit={submit} className="flex flex-col gap-4 p-5" noValidate>
          <Segmented<NewRole>
            label={t("live.accountRole")}
            value={role}
            onChange={setRole}
            options={[
              { value: "recycler", label: t("roles.recycler") },
              { value: "partner", label: t("live.rolePartner") },
              { value: "admin", label: t("roles.admin") },
            ]}
          />
          <Field label={t("live.email")}>
            {(p) => <Input {...p} type="email" value={email} onChange={(e) => setEmail(e.target.value)} dir="ltr" className="text-start" required />}
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("live.name")}>{(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} required />}</Field>
            <Field label={t("live.phone")}>{(p) => <Input {...p} type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} dir="ltr" className="text-start" />}</Field>
          </div>
          <Field label={t("live.area")}>
            {(p) => (
              <Select {...p} value={area} onChange={(e) => setArea(e.target.value)}>
                {AREA_NAMES.map((a) => (
                  <option key={a} value={a}>
                    {areaLabel(a, locale)}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          {role === "recycler" && (
            <>
              <Field label={t("live.orgName")}>{(p) => <Input {...p} value={org} onChange={(e) => setOrg(e.target.value)} />}</Field>
              <Field label={t("live.address")}>{(p) => <Input {...p} value={address} onChange={(e) => setAddress(e.target.value)} />}</Field>
              <fieldset>
                <legend className="mb-1.5 text-sm font-semibold">{t("live.materials")}</legend>
                <div className="flex flex-wrap gap-2">
                  {CATEGORY_IDS.map((c) => (
                    <ChoiceChip key={c} selected={materials.includes(c)} onClick={() => setMaterials((xs) => (xs.includes(c) ? xs.filter((x) => x !== c) : [...xs, c]))}>
                      {fmt.category(c)}
                    </ChoiceChip>
                  ))}
                </div>
              </fieldset>
            </>
          )}
          {error && (
            <p role="alert" className="text-sm font-medium text-danger">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" loading={busy} disabled={!email || !name || (role === "recycler" && materials.length === 0)}>
              {t("live.createAccount")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
