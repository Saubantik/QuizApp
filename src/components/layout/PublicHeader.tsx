import Link from "next/link";
import { GraduationCap, Shield } from "lucide-react";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

export function PublicHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2.5 font-semibold tracking-tight">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <GraduationCap className="h-5 w-5" />
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-base font-bold">QuizApp</span>
            <span className="whitespace-nowrap text-[11px] font-normal text-muted-foreground">
              Learn. Challenge. Improve.
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-5 text-sm font-medium text-muted-foreground lg:flex">
          <Link href="/#features" className="whitespace-nowrap hover:text-foreground">
            Features
          </Link>
          <Link href="/#categories" className="whitespace-nowrap hover:text-foreground">
            Categories
          </Link>
          <Link href="/about" className="whitespace-nowrap hover:text-foreground">
            About
          </Link>
          <Link href="/faq" className="whitespace-nowrap hover:text-foreground">
            FAQ
          </Link>
          <Link href="/contact" className="whitespace-nowrap hover:text-foreground">
            Contact
          </Link>
        </nav>

        <div className="flex shrink-0 items-center gap-2">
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
            className="inline-flex h-9 shrink-0 items-center justify-center whitespace-nowrap rounded-md border border-border bg-card px-3 text-sm font-medium hover:bg-muted"
          >
            User Login
          </Link>
          <Link
            href="/register"
            className="inline-flex h-9 shrink-0 items-center justify-center whitespace-nowrap rounded-md bg-primary px-3.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Start Learning
          </Link>
        </div>
      </div>
    </header>
  );
}
