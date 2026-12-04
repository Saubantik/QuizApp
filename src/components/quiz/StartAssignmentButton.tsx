"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Play } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/primitives";

export function StartAssignmentButton({
  quizId,
  assignmentId,
  disabled,
}: {
  quizId: string;
  assignmentId: string;
  disabled?: boolean;
}) {
  const router = useRouter();
  const [starting, setStarting] = useState(false);

  async function handleStart() {
    setStarting(true);
    try {
      const res = await fetch("/api/attempts/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quizId, assignmentId }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error?.message ?? "Unable to start assignment.");
        return;
      }
      router.push(`/user/play/${json.data.attemptId}`);
    } finally {
      setStarting(false);
    }
  }

  return (
    <Button size="sm" onClick={handleStart} disabled={disabled || starting}>
      <Play className="h-3.5 w-3.5" />
      {starting ? "Starting..." : "Start Assignment Quiz"}
    </Button>
  );
}
