"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Menu, Shield, X } from "lucide-react";
import brandIcon from "@/app/icon.png";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

const NAV_LINKS = [
  { href: "/#features", label: "Features" },
  { href: "/#categories", label: "Categories" },
  { href: "/about", label: "About" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
];

export function PublicHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2 font-semibold tracking-tight sm:gap-2.5">
          <Image
            src={brandIcon}
            alt="QuizApp"
            width={36}
            height={36}
            className="h-9 w-9 shrink-0 rounded-lg"
            priority
          />
          <span className="flex flex-col leading-none">
            <span className="text-base font-bold">QuizApp</span>
            <span className="hidden whitespace-nowrap text-[11px] font-normal text-muted-foreground sm:block">
              Learn. Challenge. Improve.
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-5 text-sm font-medium text-muted-foreground lg:flex">
          {NAV_LINKS.map((item) => (
            <Link key={item.href} href={item.href} className="whitespace-nowrap hover:text-foreground">
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <ThemeToggle />
          <Link
            href="/login/admin"
            className="hidden h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-border bg-background px-3 text-xs font-medium text-foreground hover:bg-muted sm:inline-flex"
          >
            <Shield className="h-3.5 w-3.5 text-primary" />
            Admin Login
          </Link>
          <Link
            href="/login/user"
            className="inline-flex h-9 shrink-0 items-center justify-center whitespace-nowrap rounded-md border border-border bg-card px-2.5 text-xs font-medium hover:bg-muted sm:px-3 sm:text-sm"
          >
            User Login
          </Link>
          <Link
            href="/register"
            className="hidden h-9 shrink-0 items-center justify-center whitespace-nowrap rounded-md bg-primary px-3.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 sm:inline-flex"
          >
            Start Learning
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border bg-background text-foreground hover:bg-muted lg:hidden"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen ? (
        <div className="border-t border-border bg-card px-4 py-3 shadow-lg lg:hidden">
          <nav className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="mt-3 flex flex-col gap-2 border-t border-border pt-3 sm:hidden">
            <Link
              href="/register"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-3.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              Start Learning
            </Link>
            <Link
              href="/login/admin"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-border bg-background px-3 text-xs font-medium text-foreground hover:bg-muted"
            >
              <Shield className="h-3.5 w-3.5 text-primary" />
              Admin Login
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  );
}
