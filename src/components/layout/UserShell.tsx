"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Compass,
  SlidersHorizontal,
  ClipboardCheck,
  School,
  FileSpreadsheet,
  History,
  BarChart3,
  Trophy,
  MessageSquareText,
  Award,
  BadgeCheck,
  BookMarked,
  CalendarDays,
  Settings,
  LogOut,
  Menu,
  X,
  GraduationCap,
  Bell,
  PenSquare,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { CommandPalette } from "@/components/layout/CommandPalette";
import { toast } from "sonner";

export interface ShellUser {
  id: string;
  fullName: string;
  username: string;
  email: string;
  level: number;
  xp: number;
}

const USER_NAV = [
  { href: "/user/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/user/quizzes", label: "Explore Quizzes", icon: Compass },
  { href: "/user/custom-quiz", label: "Custom Quiz", icon: SlidersHorizontal },
  { href: "/user/create-quiz", label: "Community Quiz", icon: PenSquare },
  { href: "/user/examinations", label: "Examinations", icon: ClipboardCheck },
  { href: "/user/classrooms", label: "Classrooms", icon: School },
  { href: "/user/assignments", label: "Assignments", icon: FileSpreadsheet },
  { href: "/user/history", label: "Score History", icon: History },
  { href: "/user/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/user/leaderboard", label: "Leaderboard", icon: Trophy },
  { href: "/user/multiplayer", label: "Multiplayer", icon: Users },
  { href: "/user/assistant", label: "Quiz Assistant", icon: MessageSquareText },
  { href: "/user/revision", label: "Revision & Flashcards", icon: BookMarked },
  { href: "/user/study-planner", label: "Study Planner", icon: CalendarDays },
  { href: "/user/achievements", label: "Achievements", icon: Award },
  { href: "/user/certificates", label: "Certificates", icon: BadgeCheck },
  { href: "/user/settings", label: "Profile & Settings", icon: Settings },
];

export function UserShell({
  user,
  unreadNotifications = 0,
  children,
}: {
  user: ShellUser;
  unreadNotifications?: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    toast.success("Signed out successfully.");
    router.push("/login/user");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-card lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-border px-5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <GraduationCap className="h-4 w-4" />
          </span>
          <div className="leading-tight">
            <p className="text-sm font-bold">QuizApp</p>
            <p className="text-[11px] text-muted-foreground">Learner Panel</p>
          </div>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
          {USER_NAV.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-border p-3">
          <div className="mb-2 rounded-md bg-muted/60 px-3 py-2">
            <p className="truncate text-sm font-medium">{user.fullName}</p>
            <p className="truncate text-xs text-muted-foreground">
              @{user.username} · Lvl {user.level} ({user.xp} XP)
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col bg-card shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-border px-4">
              <span className="font-bold">QuizApp · Learner</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation"
                className="rounded-md p-1.5 hover:bg-muted"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
              {USER_NAV.map((item) => {
                const Icon = item.icon;
                const active =
                  pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium",
                      active
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <div className="border-t border-border p-3">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-destructive hover:bg-destructive/10"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      ) : null}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-card/90 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="hidden text-sm text-muted-foreground sm:block">
              Welcome back, <span className="font-medium text-foreground">{user.fullName}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <CommandPalette
              items={USER_NAV.map((n) => ({ label: n.label, href: n.href }))}
            />
            <Link
              href="/user/custom-quiz"
              className="hidden rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 sm:inline-flex"
            >
              Quick Quiz
            </Link>
            <Link
              href="/user/notifications"
              aria-label="Notifications"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-md border border-border bg-card hover:bg-muted"
            >
              <Bell className="h-4 w-4" />
              {unreadNotifications > 0 ? (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
                  {unreadNotifications > 9 ? "9+" : unreadNotifications}
                </span>
              ) : null}
            </Link>
            <ThemeToggle />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
