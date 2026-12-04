"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Circle, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/primitives";

export function OnboardingCard({
  hasAttempts,
  initiallyDismissed,
}: {
  hasAttempts: boolean;
  initiallyDismissed: boolean;
}) {
  const [dismissed, setDismissed] = useState(initiallyDismissed);
  if (dismissed) return null;

  const steps = [
    { label: "Complete your first quiz", href: "/user/quizzes", done: hasAttempts },
    { label: "Build a Custom Quiz", href: "/user/custom-quiz", done: false },
    { label: "Explore Performance Analytics", href: "/user/analytics", done: false },
    { label: "Ask Quiz Assistant for study tips", href: "/user/assistant", done: false },
    { label: "Review Profile & Security Settings", href: "/user/settings", done: false },
  ];

  async function dismiss() {
    setDismissed(true);
    await fetch("/api/user/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "dismiss_onboarding" }),
    });
  }

  return (
    <Card className="border-primary/30 bg-primary/5">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm">Getting Started with QuizApp</CardTitle>
        <button
          type="button"
          aria-label="Dismiss onboarding checklist"
          onClick={dismiss}
          className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      </CardHeader>
      <CardContent className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {steps.map((s) => (
          <Link
            key={s.href}
            href={s.href}
            className="flex items-center gap-2 rounded-md border border-border bg-card px-3 py-2 text-xs hover:border-primary"
          >
            {s.done ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
            ) : (
              <Circle className="h-4 w-4 shrink-0 text-muted-foreground" />
            )}
            <span className={s.done ? "line-through text-muted-foreground" : "font-medium"}>
              {s.label}
            </span>
          </Link>
        ))}
      </CardContent>
    </Card>
  );
}
