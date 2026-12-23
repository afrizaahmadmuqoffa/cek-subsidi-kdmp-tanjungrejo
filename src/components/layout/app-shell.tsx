"use client";

import {
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useState } from "react";
import { AccountMenu } from "@/components/layout/account-menu";
import { BrandMark } from "@/components/layout/brand-mark";
import {
  getExtraNavItems,
  getNavGroups,
  getPageTitle,
  homePathFor,
  isActivePath,
  type NavItem,
} from "@/components/layout/nav";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { SessionUser } from "@/lib/types";
import { cn } from "@/lib/utils";

export function AppShell({ user, children }: { user: SessionUser; children: ReactNode }) {
  const pathname = usePathname();
  const title = getPageTitle(pathname);
  const home = homePathFor(user.role);
  const groups = getNavGroups(user.role);
  const extraItems = getExtraNavItems(user.role);
  const [collapsed, setCollapsed] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  function toggleSidebar() {
    setCollapsed((previous) => !previous);
  }

  const primaryTabs: NavItem[] =
    user.role === "ADMIN"
      ? groups
          .flatMap((group) => group.items)
          .filter((item) => ["/dashboard", "/cek-kuota", "/transaksi"].includes(item.href))
      : groups.flatMap((group) => group.items);
  const extraActive =
    user.role === "ADMIN" &&
    !primaryTabs.some((item) => isActivePath(pathname, item.href)) &&
    extraItems.length > 0;

  return (
    <div className="flex min-h-svh bg-background">
      <aside
        className={cn(
          "sticky top-0 hidden h-svh shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 lg:flex",
          collapsed ? "w-[76px]" : "w-64",
        )}
      >
        <div
          className={cn(
            "flex h-16 shrink-0 items-center border-b border-sidebar-border",
            collapsed ? "justify-center px-2" : "px-4",
          )}
        >
          <Link
            href={home}
            className="flex min-w-0 items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
            aria-label="Cek Subsidi KDMP — ke beranda"
          >
            <BrandMark />
            {!collapsed ? (
              <span className="min-w-0 leading-tight">
                <span className="block truncate text-[15px] font-bold tracking-tight">
                  Cek Subsidi
                </span>
                <span className="block truncate text-[10px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                  Koperasi Desa Merah Putih
                </span>
              </span>
            ) : null}
          </Link>
        </div>

        <nav aria-label="Navigasi utama" className="flex-1 overflow-y-auto px-3 py-4">
          {groups.map((group, groupIndex) => (
            <div key={group.label} className={cn(groupIndex > 0 && (collapsed ? "mt-2" : "mt-5"))}>
              {collapsed && groupIndex > 0 ? (
                <div className="mx-2 mb-2 h-px bg-sidebar-border" aria-hidden="true" />
              ) : null}
              {!collapsed ? (
                <p className="mb-1.5 px-3 text-[10px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                  {group.label}
                </p>
              ) : null}
              <ul className="grid gap-0.5">
                {group.items.map((item) => {
                  const active = isActivePath(pathname, item.href);
                  const link = (
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
                        collapsed && "justify-center px-0",
                        active
                          ? "bg-primary text-primary-foreground shadow-xs"
                          : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground",
                      )}
                    >
                      <item.icon className="size-[18px] shrink-0" aria-hidden="true" />
                      <span className={collapsed ? "sr-only" : "truncate"}>{item.label}</span>
                    </Link>
                  );
                  return (
                    <li key={item.href}>
                      {collapsed ? (
                        <Tooltip>
                          <TooltipTrigger asChild>{link}</TooltipTrigger>
                          <TooltipContent side="right">{item.label}</TooltipContent>
                        </Tooltip>
                      ) : (
                        link
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="shrink-0 border-t border-sidebar-border p-3">
          {collapsed ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="w-full hover:bg-sidebar-accent hover:text-sidebar-foreground"
                  onClick={toggleSidebar}
                  aria-label="Bentangkan sidebar"
                  aria-expanded={false}
                >
                  <ChevronRight aria-hidden="true" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right">Bentangkan sidebar</TooltipContent>
            </Tooltip>
          ) : (
            <Button
              type="button"
              variant="ghost"
              className="w-full justify-start gap-2.5 px-3 text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground aria-expanded:bg-transparent aria-expanded:text-muted-foreground"
              onClick={toggleSidebar}
              aria-label="Lipat sidebar"
              aria-expanded={!collapsed}
            >
              <ChevronLeft aria-hidden="true" />
              Lipat sidebar
            </Button>
          )}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-card px-3 sm:px-6 lg:h-16 lg:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <span className="lg:hidden">
              <BrandMark className="h-8 w-auto" />
            </span>
            <h1 className="truncate text-[15px] font-semibold tracking-tight sm:text-base lg:text-lg">
              {title}
            </h1>
          </div>
          <div className="flex items-center gap-1 sm:gap-1.5">
            <ThemeToggle />
            <AccountMenu user={user} />
          </div>
        </header>

        <main className="flex-1 px-4 pt-6 pb-28 sm:px-6 lg:px-8 lg:pb-12">{children}</main>
      </div>

      <nav
        aria-label="Navigasi utama"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <div
          className={cn(
            "grid h-16",
            user.role === "ADMIN" ? "grid-cols-4" : "grid-cols-2",
          )}
        >
          {primaryTabs.map((item) => {
            const active = isActivePath(pathname, item.href);
            return (
              <MobileTab
                key={item.href}
                icon={item.icon}
                label={item.label}
                active={active}
                href={item.href}
              />
            );
          })}
          {user.role === "ADMIN" && extraItems.length > 0 ? (
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={moreOpen}
              className="flex h-full flex-col items-center justify-center gap-1 px-1 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/60"
            >
              <MoreHorizontal
                className={cn(
                  "size-5",
                  extraActive ? "text-primary" : "text-muted-foreground",
                )}
                aria-hidden="true"
              />
              <span
                className={cn(
                  "text-[11px] leading-none font-medium",
                  extraActive ? "text-primary" : "text-muted-foreground",
                )}
              >
                Lainnya
              </span>
            </button>
          ) : null}
        </div>
      </nav>

      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent side="bottom" className="rounded-t-2xl pb-6">
          <SheetHeader className="pb-1">
            <SheetTitle>Menu Lainnya</SheetTitle>
            <SheetDescription>
              Akses cepat ke laporan, data master, dan keamanan.
            </SheetDescription>
          </SheetHeader>
          <div className="grid gap-1 px-4">
            {extraItems.map((item) => {
              const active = isActivePath(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMoreOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-16 items-center gap-3 rounded-lg px-3 py-2.5 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
                    active ? "bg-primary/10" : "hover:bg-muted",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-9 shrink-0 place-items-center rounded-lg",
                      active
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground",
                    )}
                  >
                    <item.icon className="size-[18px]" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span
                      className={cn(
                        "block text-sm font-semibold",
                        active ? "text-primary" : "text-foreground",
                      )}
                    >
                      {item.label}
                    </span>
                    {item.hint ? (
                      <span className="block truncate text-xs text-muted-foreground">
                        {item.hint}
                      </span>
                    ) : null}
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                </Link>
              );
            })}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function MobileTab({
  icon: Icon,
  label,
  active,
  href,
}: {
  icon: LucideIcon;
  label: string;
  active: boolean;
  href: string;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className="flex h-full flex-col items-center justify-center gap-1 px-1 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/60"
    >
      <span
        className={cn(
          "grid h-7 w-12 place-items-center rounded-full transition-colors",
          active ? "bg-primary/10 text-primary" : "text-muted-foreground",
        )}
      >
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <span
        className={cn(
          "text-[11px] leading-none font-medium",
          active ? "text-primary" : "text-muted-foreground",
        )}
      >
        {label}
      </span>
    </Link>
  );
}
