"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { ClipboardCheck, Play } from "lucide-react";
import { formatLabel } from "@/lib/utils";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/primitives";

interface ExamItem {
  id: string;
  code: string;
  title: string;
  subject: string;
  description: string | null;
  status: string;
  scheduledStart: string;
  scheduledEnd: string;
  durationSec: number;
  totalMarks: string;
  passingMarks: string;
  maxAttempts: number;
  myAttempts: Array<{ id: string; status: string; publishedAt: string | null }>;
}

export default function UserExaminationsPage() {
  const router = useRouter();
  const [exams, setExams] = useState<ExamItem[]>([]);
  const [startingId, setStartingId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/user/examinations")
      .then((r) => r.json())
      .then((j) => {
        if (j?.data?.examinations) setExams(j.data.examinations);
      });
  }, []);

  async function startExam(examinationId: string) {
    setStartingId(examinationId);
    try {
      const res = await fetch("/api/attempts/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ examinationId }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error?.message ?? "Cannot start examination.");
        return;
      }
      router.push(`/user/play/${json.data.attemptId}`);
    } finally {
      setStartingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Examination Portal</h1>
        <p className="text-sm text-muted-foreground">
          Assigned formal examinations with server-enforced schedules, timers, and controlled result publication.
        </p>
      </div>

      {exams.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            No examinations are currently assigned to your account.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {exams.map((ex) => {
            const activeAttempt = ex.myAttempts.find((a) => a.status === "IN_PROGRESS");
            const latestFinished = ex.myAttempts.find((a) => a.status !== "IN_PROGRESS");
            const canStart =
              (ex.status === "ACTIVE" || ex.status === "SCHEDULED") &&
              ex.myAttempts.length < ex.maxAttempts;

            return (
              <Card key={ex.id}>
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <Badge>{formatLabel(ex.status)}</Badge>
                    <span className="font-mono text-xs text-muted-foreground">{ex.code}</span>
                  </div>
                  <CardTitle className="flex items-center gap-2 pt-1">
                    <ClipboardCheck className="h-4 w-4 text-primary" /> {ex.title}
                  </CardTitle>
                  <CardDescription>{ex.description ?? ex.subject}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-xs text-muted-foreground">
                  <div className="grid grid-cols-2 gap-2">
                    <span>Duration: {Math.round(ex.durationSec / 60)} min</span>
                    <span>Marks: {ex.totalMarks} (Pass: {ex.passingMarks})</span>
                    <span>Attempts used: {ex.myAttempts.length}/{ex.maxAttempts}</span>
                    <span>Ends: {ex.scheduledEnd.slice(0, 10)}</span>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2">
                    {activeAttempt ? (
                      <Button size="sm" onClick={() => router.push(`/user/play/${activeAttempt.id}`)}>
                        Resume Active Attempt
                      </Button>
                    ) : canStart ? (
                      <Button
                        size="sm"
                        disabled={startingId === ex.id}
                        onClick={() => startExam(ex.id)}
                      >
                        <Play className="h-3.5 w-3.5" />
                        {startingId === ex.id ? "Starting..." : "Start Examination"}
                      </Button>
                    ) : null}

                    {latestFinished ? (
                      <Link
                        href={`/user/results/${latestFinished.id}`}
                        className="inline-flex h-8 items-center rounded-md border border-border px-3 text-xs font-medium text-foreground hover:bg-muted"
                      >
                        {latestFinished.publishedAt ? "View Published Result" : "Submission Status"}
                      </Link>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
