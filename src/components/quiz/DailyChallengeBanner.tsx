"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Flame, Play, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Badge, Button, Card, CardContent } from "@/components/ui/primitives";

interface DailyData {
  challenge: {
    id: string;
    challengeDate: string;
    title: string;
    description: string | null;
    xpReward: number;
  } | null;
  userAttempt: {
    id: string;
    status: string;
    percentage: string;
    passed: boolean;
  } | null;
}

export function DailyChallengeBanner() {
  const router = useRouter();
  const [data, setData] = useState<DailyData | null>(null);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    fetch("/api/daily-challenge")
      .then((r) => r.json())
      .then((j) => {
        if (j?.data) setData(j.data);
      });
  }, []);

  if (!data?.challenge) return null;

  async function startDaily() {
    setStarting(true);
    try {
      const res = await fetch("/api/daily-challenge", { method: "POST" });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error?.message ?? "Unable to start Daily Challenge.");
        return;
      }
      if (json.data.alreadyStarted && json.data.status !== "IN_PROGRESS") {
        router.push(`/user/results/${json.data.attemptId}`);
      } else {
        router.push(`/user/play/${json.data.attemptId}`);
      }
    } finally {
      setStarting(false);
    }
  }

  return (
    <Card className="border-warning/40 bg-warning/5">
      <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-warning/20 text-warning">
            <Flame className="h-5 w-5" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <p className="text-sm font-bold">{data.challenge.title}</p>
              <Badge variant="warning">+{data.challenge.xpReward} XP</Badge>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {data.challenge.description}
            </p>
          </div>
        </div>

        {data.userAttempt && data.userAttempt.status !== "IN_PROGRESS" ? (
          <Link
            href={`/user/results/${data.userAttempt.id}`}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-success/40 bg-success/10 px-3.5 text-xs font-medium text-success"
          >
            <CheckCircle2 className="h-4 w-4" />
            Completed ({Number(data.userAttempt.percentage).toFixed(0)}%) — View Result
          </Link>
        ) : (
          <Button size="sm" onClick={startDaily} disabled={starting}>
            <Play className="h-3.5 w-3.5" />
            {data.userAttempt
              ? "Resume Daily Challenge"
              : starting
                ? "Starting..."
                : "Play Daily Challenge"}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
