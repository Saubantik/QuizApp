import Link from "next/link";
import { FileQuestion } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-muted text-muted-foreground">
        <FileQuestion className="h-7 w-7" />
      </div>
      <h1 className="text-3xl font-bold tracking-tight">404 — Page Not Found</h1>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        The page or assessment resource you requested does not exist or has been moved.
      </p>
      <div className="mt-6 flex gap-3">
        <Link
          href="/"
          className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Return Home
        </Link>
        <Link
          href="/login"
          className="inline-flex h-10 items-center justify-center rounded-md border border-border bg-card px-4 text-sm font-medium hover:bg-muted"
        >
          Sign In
        </Link>
      </div>
    </div>
  );
}
