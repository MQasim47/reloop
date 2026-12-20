import {
  Bell,
  Boxes,
  ChartColumn,
  Gift,
  History,
  House,
  Inbox,
  LayoutDashboard,
  ListChecks,
  MessageSquareWarning,
  Package,
  PlusCircle,
  Recycle,
  ScanLine,
  ShieldCheck,
  Ticket,
  Truck,
  User,
  Users,
  Wallet,
  Weight,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@/lib/domain/types";
import type { TKey } from "@/lib/i18n/core";

export interface NavItem {
  href: string;
  label: TKey;
  icon: LucideIcon;
  /** Exact match only (for index routes). */
  exact?: boolean;
  badge?: "notifications" | "verification" | "disputes" | "incoming" | "ready" | "inquiries";
  section?: "main" | "manage";
}

export const NAV: Record<Role, { items: NavItem[]; bottom: string[]; home: string }> = {
  household: {
    home: "/household",
    items: [
      { href: "/household", label: "nav.household.home", icon: House, exact: true },
      { href: "/household/book", label: "nav.household.book", icon: PlusCircle },
      { href: "/household/pickups", label: "nav.household.pickups", icon: Package },
      { href: "/household/rewards", label: "nav.household.rewards", icon: Gift },
      { href: "/household/notifications", label: "nav.household.notifications", icon: Bell, badge: "notifications" },
      { href: "/household/profile", label: "nav.household.profile", icon: User },
    ],
    bottom: ["/household", "/household/pickups", "/household/book", "/household/rewards", "/household/profile"],
  },
  collector: {
    home: "/collector",
    items: [
      { href: "/collector", label: "nav.collector.requests", icon: Inbox, exact: true },
      { href: "/collector/active", label: "nav.collector.active", icon: Weight },
      { href: "/collector/batches", label: "nav.collector.batches", icon: Boxes, badge: "ready" },
      { href: "/collector/earnings", label: "nav.collector.earnings", icon: Wallet },
      { href: "/collector/profile", label: "nav.collector.profile", icon: User },
    ],
    bottom: ["/collector", "/collector/active", "/collector/batches", "/collector/earnings", "/collector/profile"],
  },
  recycler: {
    home: "/recycler",
    items: [
      { href: "/recycler", label: "nav.recycler.incoming", icon: Truck, exact: true, badge: "incoming" },
      { href: "/recycler/receive", label: "nav.recycler.receive", icon: ScanLine },
      { href: "/recycler/history", label: "nav.recycler.history", icon: History },
      { href: "/recycler/summary", label: "nav.recycler.summary", icon: ChartColumn },
      { href: "/recycler/profile", label: "nav.recycler.profile", icon: User },
    ],
    bottom: ["/recycler", "/recycler/receive", "/recycler/history", "/recycler/summary", "/recycler/profile"],
  },
  admin: {
    home: "/admin",
    items: [
      { href: "/admin", label: "nav.admin.overview", icon: LayoutDashboard, exact: true, section: "main" },
      { href: "/admin/verification", label: "nav.admin.verification", icon: ShieldCheck, badge: "verification", section: "main" },
      { href: "/admin/disputes", label: "nav.admin.disputes", icon: MessageSquareWarning, badge: "disputes", section: "main" },
      { href: "/admin/pickups", label: "nav.admin.pickups", icon: Recycle, section: "main" },
      { href: "/admin/users", label: "nav.admin.users", icon: Users, section: "manage" },
      { href: "/admin/rates", label: "nav.admin.rates", icon: ListChecks, section: "manage" },
      { href: "/admin/coupons", label: "nav.admin.coupons", icon: Ticket, section: "manage" },
      { href: "/admin/inquiries", label: "nav.admin.inquiries", icon: Inbox, badge: "inquiries", section: "manage" },
    ],
    bottom: [],
  },
};
