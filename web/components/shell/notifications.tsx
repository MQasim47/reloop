"use client";

import Link from "next/link";
import {
  BadgeCheck,
  Bell,
  CircleAlert,
  Gift,
  Inbox,
  PackageCheck,
  Recycle,
  Scale,
  Sparkles,
  Ticket,
  Truck,
  X,
  type LucideIcon,
} from "lucide-react";
import { groupBatchable } from "@/lib/domain/batch";
import type { AppNotification, CategoryId, NotificationKind, Role } from "@/lib/domain/types";
import { useData, useRepo } from "@/lib/data/queries";
import type { TKey } from "@/lib/i18n/core";
import { useT } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";
import { EmptyState } from "@/components/ui/states";

const ICON: Record<NotificationKind, LucideIcon> = {
  pickup_requested: Inbox,
  pickup_accepted: BadgeCheck,
  pickup_collected: Scale,
  pickup_confirmed: BadgeCheck,
  pickup_disputed: CircleAlert,
  pickup_delivered: Recycle,
  pickup_cancelled: X,
  points_ready: Sparkles,
  points_held: CircleAlert,
  points_earned: Gift,
  dispute_resolved: BadgeCheck,
  batch_incoming: Truck,
  batch_received: PackageCheck,
  batch_flagged: CircleAlert,
  verification_approved: BadgeCheck,
  coupon_redeemed: Ticket,
};

const TONE: Partial<Record<NotificationKind, string>> = {
  pickup_disputed: "bg-danger-soft text-danger",
  batch_flagged: "bg-danger-soft text-danger",
  points_held: "bg-warning-soft text-warning",
  points_ready: "bg-spark text-on-spark",
  pickup_delivered: "bg-spark text-on-spark",
  points_earned: "bg-spark text-on-spark",
  pickup_collected: "bg-warning-soft text-warning",
};

export function useNotificationText() {
  const { t, fmt, pick } = useT();
  const coupons = useData((db) => db.coupons);
  return (n: AppNotification) => {
    const params: Record<string, string | number> = { ...n.params };
    if (typeof params.material === "string") params.material = fmt.category(params.material as CategoryId);
    if (typeof params.area === "string") params.area = fmt.area(params.area);
    if (typeof params.kg === "number") params.kg = fmt.number(params.kg, 1);
    if (typeof params.points === "number") params.points = fmt.number(params.points);
    if (n.kind === "coupon_redeemed") {
      const c = coupons?.find((x) => x.id === params.couponId || x.title.en === params.title);
      if (c) params.title = pick(c.title);
    }
    return t(`notifications.kinds.${n.kind}` as TKey, params);
  };
}

export function NotificationList({ userId, limit, compact }: { userId: string; limit?: number; compact?: boolean }) {
  const { t, fmt } = useT();
  const repo = useRepo();
  const text = useNotificationText();
  const items = useData((db) => db.notifications.filter((n) => n.userId === userId)) ?? [];
  const shown = limit ? items.slice(0, limit) : items;

  if (shown.length === 0) {
    return <EmptyState icon={Bell} title={t("notifications.emptyTitle")} body={t("notifications.emptyBody")} compact={compact} />;
  }
  return (
    <ul className="divide-y divide-line">
      {shown.map((n) => {
        const Icon = ICON[n.kind];
        const body = (
          <div className={cn("flex items-start gap-3 py-3.5", !n.read && "")}>
            <span className={cn("mt-0.5 grid size-9 shrink-0 place-items-center rounded-full", TONE[n.kind] ?? "bg-surface text-fg")}>
              <Icon className="size-[18px]" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className={cn("text-sm leading-snug", n.read ? "text-muted" : "font-semibold text-fg")}>{text(n)}</p>
              <p className="mt-0.5 text-xs text-muted">{fmt.relative(n.at)}</p>
            </div>
            {!n.read && <span className="mt-2 size-2 shrink-0 rounded-full bg-copper" aria-label={t("common.new")} />}
          </div>
        );
        return (
          <li key={n.id}>
            {n.href ? (
              <Link href={n.href} onClick={() => !n.read && repo.notifications.markRead(n.id)} className="-mx-2 block rounded-md px-2 transition-colors hover:bg-fg/[0.03]">
                {body}
              </Link>
            ) : (
              body
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Counts shown as badges in navigation. */
export function useNavBadges(role: Role | null, userId: string | null) {
  return (
    useData((db) => {
      const unread = db.notifications.filter((n) => n.userId === userId && !n.read).length;
      const out: Record<string, number> = { notifications: unread };
      if (role === "admin") {
        out.verification = db.collectors.filter((c) => c.verification === "pending").length + db.recyclers.filter((r) => r.verification === "pending").length;
        out.disputes = db.disputes.filter((d) => d.status === "open").length + db.batches.filter((b) => b.status === "FLAGGED").length;
        out.inquiries = db.inquiries.filter((i) => !i.handled).length;
      }
      if (role === "recycler") {
        const r = db.recyclers.find((x) => x.userId === userId);
        out.incoming = db.batches.filter((b) => b.recyclerId === r?.id && b.status === "IN_TRANSIT").length;
      }
      if (role === "collector" && userId) {
        out.ready = groupBatchable(db.pickups, db.batches, userId).length;
      }
      return out;
    }) ?? {}
  );
}
