"use client";

import { Download, Search, SearchX } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { useData, useMe, useRepo } from "@/lib/data/queries";
import { ROLES, type Role, type User } from "@/lib/domain/types";
import { errorMessage } from "@/lib/i18n/errors";
import { useT } from "@/lib/i18n/provider";
import { Button } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/card";
import { Segmented } from "@/components/ui/controls";
import { Avatar, Table, TD, TH, THead, TR } from "@/components/ui/data-display";
import { Input } from "@/components/ui/field";
import { EmptyState, PageSkeleton } from "@/components/ui/states";
import { Badge, VerificationChip } from "@/components/ui/status-chip";
import { exportUsers } from "@/components/admin/exports";
import { CreateAccountButton } from "@/components/admin/create-account";

const PAGE = 30;

function StatusButton({ user }: { user: User }) {
  const repo = useRepo();
  const me = useMe();
  const { t } = useT();
  const [busy, setBusy] = useState(false);
  if (user.id === me.id) return null;
  const suspended = user.status === "suspended";
  return (
    <Button
      size="sm"
      variant={suspended ? "outline" : "ghost"}
      loading={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await repo.admin.setUserStatus(user.id, suspended ? "active" : "suspended");
          toast.success(t("toast.userUpdated", { name: user.name }));
        } catch (e) {
          toast.error(errorMessage(t, e));
        } finally {
          setBusy(false);
        }
      }}
    >
      {suspended ? t("admin.reactivate") : t("admin.suspend")}
    </Button>
  );
}

export default function AdminUsers() {
  const { t, fmt } = useT();
  const [role, setRole] = useState<Role | "all">("all");
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const db = useData((d) => d);

  const rows = useMemo(() => {
    if (!db) return [];
    const needle = q.trim().toLowerCase();
    return [...db.users]
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .filter((u) => (role === "all" || u.role === role) && (!needle || u.name.toLowerCase().includes(needle) || u.phone.replace(/\s/g, "").includes(needle.replace(/\s/g, "")) || u.area.toLowerCase().includes(needle)));
  }, [db, role, q]);

  if (!db) return <PageSkeleton rows={6} />;
  const count = (r: Role) => db.users.filter((u) => u.role === r).length;
  const shown = rows.slice(0, limit);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t("admin.usersTitle")}
        description={t("admin.usersBody")}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => {
                exportUsers(db);
                toast.success(t("toast.exported"));
              }}
            >
              <Download className="size-4" aria-hidden />
              {t("common.exportCsv")}
            </Button>
            <CreateAccountButton />
          </div>
        }
      />
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="overflow-x-auto scrollbar-none">
          <Segmented<Role | "all">
            value={role}
            onChange={setRole}
            label={t("admin.role")}
            options={[{ value: "all", label: t("common.all"), count: db.users.length }, ...ROLES.map((r) => ({ value: r, label: t(`roles.${r}`), count: count(r) }))]}
          />
        </div>
        <div className="relative lg:w-72">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("common.search")} aria-label={t("common.search")} className="ps-9" />
        </div>
      </div>
      {rows.length === 0 ? (
        <Card>
          <EmptyState icon={SearchX} title={t("common.noResults")} compact />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <THead>
                <TR>
                  <TH>{t("common.name")}</TH>
                  <TH>{t("admin.role")}</TH>
                  <TH className="hidden md:table-cell">{t("common.phone")}</TH>
                  <TH className="hidden lg:table-cell">{t("common.area")}</TH>
                  <TH className="hidden sm:table-cell">{t("admin.joined")}</TH>
                  <TH>{t("common.status")}</TH>
                  <TH className="text-end">
                    <span className="sr-only">{t("common.actions")}</span>
                  </TH>
                </TR>
              </THead>
              <tbody>
                {shown.map((u) => {
                  const c = u.role === "collector" ? db.collectors.find((x) => x.userId === u.id) : undefined;
                  const r = u.role === "recycler" ? db.recyclers.find((x) => x.userId === u.id) : undefined;
                  const verification = c?.verification ?? r?.verification;
                  return (
                    <TR key={u.id}>
                      <TD>
                        <div className="flex items-center gap-3">
                          <Avatar name={u.name} className="size-8 text-xs" />
                          <div className="min-w-0">
                            <div className="truncate font-medium">{u.name}</div>
                            {r && <div className="truncate text-xs text-muted">{r.name}</div>}
                          </div>
                        </div>
                      </TD>
                      <TD>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {t(`roles.${u.role}`)}
                          {verification && verification !== "verified" && <VerificationChip status={verification} />}
                        </div>
                      </TD>
                      <TD className="num hidden md:table-cell" dir="ltr">
                        {u.phone}
                      </TD>
                      <TD className="hidden lg:table-cell">{fmt.area(u.area)}</TD>
                      <TD className="hidden text-muted sm:table-cell">{fmt.date(u.createdAt, "medium")}</TD>
                      <TD>{u.status === "active" ? <Badge tone="spark">{t("admin.active")}</Badge> : <Badge tone="danger">{t("admin.suspended")}</Badge>}</TD>
                      <TD className="text-end">
                        <StatusButton user={u} />
                      </TD>
                    </TR>
                  );
                })}
              </tbody>
            </Table>
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-line p-3 text-sm text-muted">
            <span>{t("common.showing", { count: shown.length, total: rows.length })}</span>
            {shown.length < rows.length && (
              <Button variant="ghost" size="sm" onClick={() => setLimit((l) => l + PAGE)}>
                {t("common.showMore")}
              </Button>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}
