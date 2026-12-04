"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  HelpCircle,
  FolderTree,
  FileCheck2,
  ClipboardList,
  School,
  FileSpreadsheet,
  PenTool,
  BarChart3,
  FileBarChart2,
  Flag,
  Megaphone,
  ScrollText,
  Activity,
  Settings,
  LogOut,
  Menu,
  X,
  Shield,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { CommandPalette } from "@/components/layout/CommandPalette";
import { toast } from "sonner";

export interface AdminShellUser {
  id: string;
  fullName: string;
  username: string;
  email: string;
}

const ADMIN_NAV = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/users", label: "User Management", icon: Users },
  { href: "/admin/questions", label: "Question Bank", icon: HelpCircle },
  { href: "/admin/categories", label: "Categories", icon: FolderTree },
  { href: "/admin/quizzes", label: "Official Quizzes", icon: FileCheck2 },
  { href: "/admin/examinations", label: "Examinations", icon: ClipboardList },
  { href: "/admin/grading", label: "Manual Grading", icon: PenTool },
  { href: "/admin/classrooms", label: "Classrooms", icon: School },
  { href: "/admin/assignments", label: "Assignments", icon: FileSpreadsheet },
  { href: "/admin/analytics", label: "Platform Analytics", icon: BarChart3 },
  { href: "/admin/reports", label: "Reports & Exports", icon: FileBarChart2 },
  { href: "/admin/moderation", label: "Moderation", icon: Flag },
  { href: "/admin/announcements", label: "Announcements", icon: Megaphone },
  { href: "/admin/audit-logs", label: "Audit Logs", icon: ScrollText },
  { href: "/admin/system", label: "System Health", icon: Activity },
  { href: "/admin/settings", label: "Platform Settings", icon: Settings },
];

export function AdminShell({
  admin,
  children,
}: {
  admin: AdminShellUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    toast.success("Administrator session ended.");
    router.push("/login/admin");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-card lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-border px-5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-foreground text-background">
            <Shield className="h-4 w-4" />
          </span>
          <div className="leading-tight">
            <p className="text-sm font-bold">QuizApp Admin</p>
            <p className="text-[11px] text-muted-foreground">Administration Console</p>
          </div>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
          {ADMIN_NAV.map((item) => {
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
                    ? "bg-foreground text-background"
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
            <p className="truncate text-sm font-medium">{admin.fullName}</p>
            <p className="truncate text-xs text-muted-foreground">
              Administrator · {admin.email}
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

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col bg-card shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-border px-4">
              <span className="font-bold">QuizApp · Admin</span>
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
              {ADMIN_NAV.map((item) => {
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
                        ? "bg-foreground text-background"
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
            <span className="inline-flex items-center gap-1.5 rounded-md bg-foreground/10 px-2.5 py-1 text-xs font-semibold text-foreground">
              <Shield className="h-3.5 w-3.5" />
              Administrator Console
            </span>
          </div>

          <div className="flex items-center gap-2">
            <CommandPalette
              items={ADMIN_NAV.map((n) => ({ label: n.label, href: n.href }))}
            />
            <Link
              href="/admin/questions"
              className="hidden rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 sm:inline-flex"
            >
              + Add Question
            </Link>
            <ThemeToggle />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
