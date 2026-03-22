"use client";

import { Bell, LogOut } from "lucide-react";
import { User, UserRole } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ROLE_LABELS, ROLE_BADGE_COLORS } from "@/lib/constants";
import { getInitials } from "@/lib/utils";
import { cn } from "@/lib/utils";

interface HeaderProps {
  user: User;
  onLogout: () => void;
  unreadCount?: number;
  title?: string;
}

export function Header({ user, onLogout, unreadCount = 0, title }: HeaderProps) {
  const roleLabel = ROLE_LABELS[user.role as UserRole];
  const roleBadgeColor = ROLE_BADGE_COLORS[user.role as UserRole];

  return (
    <header className="flex h-14 items-center justify-between border-b border-border bg-surface px-6">
      <div>
        {title && (
          <h1 className="text-base font-semibold text-text-primary">{title}</h1>
        )}
      </div>

      <div className="flex items-center gap-3">
        <button
          className="relative rounded-lg p-2 text-text-muted hover:bg-bg hover:text-text-primary transition-colors"
          aria-label="Notifications"
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-error text-[10px] font-bold text-white">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </button>

        <div className="flex items-center gap-2.5 border-l border-border pl-3">
          <div
            className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-semibold text-white"
            aria-hidden="true"
          >
            {getInitials(user.full_name)}
          </div>
          <div className="hidden sm:block">
            <p className="text-sm font-medium text-text-primary leading-none">
              {user.full_name}
            </p>
            <div className="mt-1">
              <span
                className={cn(
                  "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
                  roleBadgeColor
                )}
              >
                {roleLabel}
              </span>
            </div>
          </div>
        </div>

        <Button
          variant="tertiary"
          size="sm"
          onClick={onLogout}
          className="text-text-muted hover:text-error"
          aria-label="Logout"
        >
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline">Logout</span>
        </Button>
      </div>
    </header>
  );
}
