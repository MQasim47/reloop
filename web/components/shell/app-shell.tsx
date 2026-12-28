"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, ExternalLink, LogOut, Menu } from "lucide-react";
import { Dialog as D } from "radix-ui";
import { useEffect, useState, type ReactNode } from "react";
import type { Role } from "@/lib/domain/types";
import { useLiveStatus, useSession } from "@/lib/data/queries";
import { refreshSnapshot } from "@/lib/data/supabase/live-repository";
import { useT } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/data-display";
import { Dialog, DialogContent, SheetContent } from "@/components/ui/dialog";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/ui/states";
import { DemoSwitcher } from "@/components/demo/demo-switcher";
import { NAV, type NavItem } from "./nav-config";
import { NotificationList, useNavBadges } from "./notifications";
import { LanguageToggle, ThemeToggle } from "./preferences";

function isActive(pathname: string, item: NavItem) {
  return item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
}

function NavLinks({ role, onNavigate, badges }: { role: Role; onNavigate?: () => void; badges: Record<string, number> }) {
  const pathname = usePathname();
  const { t } = useT();
  const items = NAV[role].items;
  const sections = role === "admin" ? (["main", "manage"] as const) : ([undefined] as const);
  return (
    <nav className="flex flex-col gap-5">
      {sections.map((section) => (
        <div key={section ?? "all"} className="flex flex-col gap-0.5">
          {section && <div className="mb-1 px-3 text-[11px] font-semibold tracking-wider text-on-panel-muted/80 uppercase">{t(`nav.sections.${section}`)}</div>}
          {items
            .filter((i) => i.section === section)
            .map((item) => {
              const active = isActive(pathname, item);
              const count = item.badge ? badges[item.badge] ?? 0 : 0;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group relative flex h-11 items-center gap-3 rounded-md px-3 text-[15px] font-medium transition-colors",
                    active ? "bg-on-panel/[0.09] text-on-panel" : "text-on-panel-muted hover:bg-on-panel/[0.05] hover:text-on-panel",
                  )}
                >
                  {active && <span className="absolute inset-y-2 start-0 w-[3px] rounded-full bg-[var(--color-brand-copper)]" aria-hidden />}
                  <item.icon className={cn("size-[18px] shrink-0", active ? "text-[var(--color-brand-copper)]" : "")} aria-hidden />
                  <span className="flex-1 truncate">{t(item.label)}</span>
                  {count > 0 && (
                    <span className="num grid h-5 min-w-5 place-items-center rounded-full bg-[var(--color-brand-copper)] px-1.5 text-[11px] font-semibold text-ink">{count}</span>
                  )}
                </Link>
              );
            })}
        </div>
      ))}
    </nav>
  );
}

function UserBlock({ tone = "panel" }: { tone?: "panel" | "default" }) {
  const { user, signOut } = useSession();
  const { t } = useT();
  const router = useRouter();
  if (!user) return null;
  return (
    <div className={cn("flex items-center gap-3 rounded-md p-2", tone === "panel" ? "bg-on-panel/[0.05]" : "bg-surface")}>
      <Avatar name={user.name} tone={tone === "panel" ? "panel" : "mist"} className="size-9 text-xs" />
      <div className="min-w-0 flex-1">
        <div className={cn("truncate text-sm font-semibold", tone === "panel" ? "text-on-panel" : "text-fg")}>{user.name}</div>
        <div className={cn("truncate text-xs", tone === "panel" ? "text-on-panel-muted" : "text-muted")}>{t(`roles.${user.role}`)}</div>
      </div>
      <button
        type="button"
        onClick={() => {
          signOut();
          router.push("/sign-in");
        }}
        aria-label={t("common.signOut")}
        className={cn("grid size-9 place-items-center rounded-md transition-colors", tone === "panel" ? "text-on-panel-muted hover:bg-on-panel/10 hover:text-on-panel" : "text-muted hover:bg-fg/5")}
      >
        <LogOut className="size-4 flip-rtl" />
      </button>
    </div>
  );
}

function NotificationBell({ userId, count, role }: { userId: string; count: number; role: Role }) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const button = (
    <span className="relative grid size-10 place-items-center rounded-md text-fg transition-colors hover:bg-fg/[0.06]">
      <Bell className="size-[18px]" aria-hidden />
      {count > 0 && (
        <span className="num absolute end-1 top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-copper px-1 text-[10px] font-bold text-on-copper">{count}</span>
      )}
    </span>
  );
  if (role === "household") {
    return (
      <Link href="/household/notifications" aria-label={`${t("common.notifications")} (${count})`}>
        {button}
      </Link>
    );
  }
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <D.Trigger aria-label={`${t("common.notifications")} (${count})`}>{button}</D.Trigger>
      <DialogContent title={t("notifications.title")} closeLabel={t("common.close")}>
        <div onClick={(e) => (e.target as HTMLElement).closest("a") && setOpen(false)}>
          <NotificationList userId={userId} limit={20} compact />
        </div>
      </DialogContent>
    </Dialog>
  );
}

function BottomNav({ role, badges }: { role: Role; badges: Record<string, number> }) {
  const pathname = usePathname();
  const { t } = useT();
  const items = NAV[role].bottom.map((href) => NAV[role].items.find((i) => i.href === href)!).filter(Boolean);
  if (items.length === 0) return null;
  const big = role === "collector";
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg/92 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
      aria-label={t("common.menu")}
    >
      <div className="mx-auto flex max-w-xl">
        {items.map((item) => {
          const active = isActive(pathname, item);
          const count = item.badge ? badges[item.badge] ?? 0 : 0;
          const isBook = item.href === "/household/book";
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex flex-1 flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors",
                big ? "h-[68px]" : "h-16",
                active ? "text-fg" : "text-muted",
              )}
            >
              {isBook ? (
                <span className="grid size-11 -translate-y-1 place-items-center rounded-full bg-copper text-on-copper shadow-e1">
                  <item.icon className="size-6" aria-hidden />
                </span>
              ) : (
                <span className="relative">
                  <item.icon className={cn(big ? "size-6" : "size-[22px]", active && "text-copper")} aria-hidden strokeWidth={active ? 2.2 : 1.8} />
                  {count > 0 && <span className="num absolute -end-2 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-copper px-1 text-[10px] font-bold text-on-copper">{count}</span>}
                </span>
              )}
              <span className={cn("max-w-full truncate px-1", isBook && "-mt-1")}>{t(item.label)}</span>
              {active && !isBook && <span className="absolute top-0 h-[3px] w-8 rounded-b-full bg-copper" aria-hidden />}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

/** Guards a role area: waits for the store, redirects to sign-in, or explains a wrong role. */
function RoleGate({ role, children }: { role: Role; children: ReactNode }) {
  const { ready, user } = useSession();
  const status = useLiveStatus();
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useT();

  useEffect(() => {
    // Live mode: an account without a profile, or a partner account, belongs on the sign-in page.
    if (status === "needs_profile" || status === "partner") router.replace("/sign-in");
    else if (ready && !user) router.replace(`/sign-in?next=${encodeURIComponent(pathname)}`);
  }, [ready, user, status, router, pathname]);

  if (status === "error") return <ErrorState onRetry={() => void refreshSnapshot()} />;
  if (!ready || !user) return <PageSkeleton />;
  if (user.role !== role) {
    return (
      <EmptyState
        title={t("states.wrongRole", { role: t(`roles.${role}`) })}
        body={t("states.wrongRoleBody", { current: t(`roles.${user.role}`) })}
        action={
          <Button asChild>
            <Link href={NAV[user.role].home}>{t("states.goToMyApp")}</Link>
          </Button>
        }
      />
    );
  }
  return <>{children}</>;
}

export function AppShell({ role, children }: { role: Role; children: ReactNode }) {
  const { t } = useT();
  const { user } = useSession();
  const badges = useNavBadges(role, user?.id ?? null);
  const [menuOpen, setMenuOpen] = useState(false);
  const narrow = role === "collector";
  const hasBottom = NAV[role].bottom.length > 0;

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[264px_1fr]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-copper focus:px-4 focus:py-2 focus:text-on-copper">
        {t("common.skipToContent")}
      </a>

      {/* Desktop sidebar */}
      <div className="hidden bg-panel lg:block">
      <aside className="sticky top-0 flex h-dvh flex-col gap-6 px-4 py-6 text-on-panel">
        <Link href={NAV[role].home} className="px-2 text-on-panel" aria-label={t("brand.homeLink")}>
          <Logo />
        </Link>
        <div className="flex-1 overflow-y-auto">
          <NavLinks role={role} badges={badges} />
        </div>
        <div className="flex flex-col gap-3">
          <Link href="/" className="flex items-center gap-2 px-3 text-xs font-medium text-on-panel-muted hover:text-on-panel">
            <ExternalLink className="size-3.5" aria-hidden />
            {t("shell.viewSite")}
          </Link>
          <UserBlock />
        </div>
      </aside>
      </div>

      <div className="flex min-w-0 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 border-b border-line/70 bg-bg/88 backdrop-blur-md">
          <div className={cn("mx-auto flex h-16 items-center gap-2 px-4 sm:px-6 lg:px-10", narrow ? "max-w-2xl lg:max-w-3xl" : "max-w-6xl")}>
            <Dialog open={menuOpen} onOpenChange={setMenuOpen}>
              <D.Trigger asChild>
                <button type="button" className="-ms-2 grid size-10 place-items-center rounded-md hover:bg-fg/[0.06] lg:hidden" aria-label={t("common.openMenu")}>
                  <Menu className="size-5" />
                </button>
              </D.Trigger>
              <SheetContent label={t("common.menu")}>
                <div className="flex h-full flex-col gap-6 px-4 py-6">
                  <div className="px-2">
                    <Logo />
                  </div>
                  <div className="flex-1 overflow-y-auto">
                    <NavLinks role={role} badges={badges} onNavigate={() => setMenuOpen(false)} />
                  </div>
                  <div className="flex items-center gap-1 px-1">
                    <LanguageToggle tone="panel" />
                    <ThemeToggle tone="panel" />
                  </div>
                  <UserBlock />
                </div>
              </SheetContent>
            </Dialog>
            <Link href={NAV[role].home} className="lg:hidden" aria-label={t("brand.homeLink")}>
              <Logo className="text-fg" markClassName="size-6" />
            </Link>
            <div className="flex-1" />
            <div className="hidden items-center sm:flex">
              <LanguageToggle />
              <ThemeToggle />
            </div>
            {user && <NotificationBell userId={user.id} count={badges.notifications ?? 0} role={role} />}
          </div>
        </header>

        <main
          id="main"
          className={cn(
            "mx-auto w-full flex-1 px-4 pt-6 sm:px-6 sm:pt-8 lg:px-10 lg:pb-16",
            narrow ? "max-w-2xl lg:max-w-3xl" : "max-w-6xl",
            hasBottom ? "pb-28" : "pb-16",
          )}
        >
          <RoleGate role={role}>{children}</RoleGate>
        </main>
      </div>

      {hasBottom && <BottomNav role={role} badges={badges} />}
      <DemoSwitcher />
    </div>
  );
}
