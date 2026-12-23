"use client";

import { ChevronDown, KeyRound, Loader2, LogOut } from "lucide-react";
import { useState, useTransition } from "react";
import { logoutAction } from "@/app/actions/auth";
import { ChangePasswordDialog } from "@/components/layout/change-password-dialog";
import { getInitials } from "@/components/layout/nav";
import { RoleBadge } from "@/components/shared/status-badges";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ROLE_LABEL } from "@/lib/labels";
import type { SessionUser } from "@/lib/types";

export function AccountMenu({ user }: { user: SessionUser }) {
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [logoutPending, startLogout] = useTransition();

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            className="h-10 gap-2 rounded-lg px-1.5 sm:pr-2.5"
            aria-label="Buka menu akun"
          >
            <Avatar className="size-8">
              <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                {getInitials(user.full_name)}
              </AvatarFallback>
            </Avatar>
            <span className="hidden min-w-0 flex-col items-start leading-tight md:flex">
              <span className="max-w-36 truncate text-[13px] font-semibold">{user.full_name}</span>
              <span className="text-[11px] font-medium text-muted-foreground">
                {ROLE_LABEL[user.role]} · @{user.username}
              </span>
            </span>
            <ChevronDown className="hidden size-4 text-muted-foreground md:block" aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuLabel className="p-2 font-normal">
            <div className="flex items-center gap-2.5">
              <Avatar className="size-9">
                <AvatarFallback className="bg-primary/10 text-sm font-semibold text-primary">
                  {getInitials(user.full_name)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">{user.full_name}</p>
                <p className="truncate text-xs text-muted-foreground">@{user.username}</p>
              </div>
            </div>
            <div className="mt-2.5">
              <RoleBadge role={user.role} />
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="gap-2 py-2.5" onSelect={() => setPasswordOpen(true)}>
            <KeyRound aria-hidden="true" />
            Ganti Password
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            className="gap-2 py-2.5"
            disabled={logoutPending}
            aria-busy={logoutPending}
            onSelect={(event) => {
              event.preventDefault();
              if (logoutPending) return;
              startLogout(async () => {
                await logoutAction();
              });
            }}
          >
            {logoutPending ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : (
              <LogOut aria-hidden="true" />
            )}
            {logoutPending ? "Keluar…" : "Keluar"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {passwordOpen ? (
        <ChangePasswordDialog onClose={() => setPasswordOpen(false)} />
      ) : null}
    </>
  );
}
