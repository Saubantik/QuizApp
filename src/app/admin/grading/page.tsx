"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Label } from "@/components/ui/primitives";

interface GradingItem {
  id: string;
  questionSnapshotJson: { questionText?: string; explanation?: string };
  selectedAnswerJson: unknown;
  maxMarks: string;
  marksAwarded: string;
  examinerComment: string | null;
  gradedAt: string | null;
  attempt: {
    id: string;
    title: string;
    status: string;
    user: { fullName: string; username: string };
  };
}

export default function AdminGradingPage() {
  const [items, setItems] = useState<GradingItem[]>([]);
  const [marksMap, setMarksMap] = useState<Record<string, string>>({});
  const [commentMap, setCommentMap] = useState<Record<string, string>>({});

  async function load() {
    const res = await fetch("/api/admin/grading");
    const json = await res.json();
    if (res.ok) setItems(json.data.items);
  }

  useEffect(() => {
    void load();
  }, []);

  async function submitGrade(item: GradingItem) {
    const marks = Number(marksMap[item.id] ?? item.marksAwarded ?? 0);
    const comment = commentMap[item.id] ?? item.examinerComment ?? "";
    const res = await fetch("/api/admin/grading", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        attemptQuestionId: item.id,
        marks,
        comment,
        reason: item.gradedAt ? "Admin grade adjustment" : "Initial manual grading",
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json?.error?.message ?? "Failed to record grade.");
      return;
    }
    toast.success("Grade saved and attempt totals recalculated.");
    void load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Manual Grading &amp; Gradebook</h1>
        <p className="text-sm text-muted-foreground">
          Review descriptive responses, award partial or full marks, and record examiner feedback.
        </p>
      </div>

      {items.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            No descriptive responses currently in the grading queue.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <Card key={item.id}>
              <CardHeader className="flex flex-row items-start justify-between gap-4">
                <div>
                  <CardTitle className="text-base">{item.attempt.title}</CardTitle>
                  <CardDescription>
                    Student: {item.attempt.user.fullName} (@{item.attempt.user.username}) · Max Marks:{" "}
                    {item.maxMarks}
                  </CardDescription>
                </div>
                <Badge variant={item.gradedAt ? "success" : "warning"}>
                  {item.gradedAt ? "Graded" : "Pending"}
                </Badge>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="rounded-md bg-muted/60 p-3 text-sm">
                  <p className="text-xs font-semibold uppercase text-muted-foreground">Question</p>
                  <p className="mt-1">{item.questionSnapshotJson?.questionText}</p>
                </div>
                <div className="rounded-md border border-border p-3 text-sm">
                  <p className="text-xs font-semibold uppercase text-muted-foreground">
                    Student Response
                  </p>
                  <p className="mt-1 whitespace-pre-wrap">
                    {String(item.selectedAnswerJson ?? "(No response submitted)")}
                  </p>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1">
                    <Label>Marks (0 – {item.maxMarks})</Label>
                    <Input
                      type="number"
                      step="0.25"
                      min={0}
                      max={Number(item.maxMarks)}
                      value={marksMap[item.id] ?? String(item.marksAwarded ?? 0)}
                      onChange={(e) =>
                        setMarksMap((m) => ({ ...m, [item.id]: e.target.value }))
                      }
                    />
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <Label>Examiner Feedback</Label>
                    <Input
                      placeholder="Concise feedback for the learner..."
                      value={commentMap[item.id] ?? item.examinerComment ?? ""}
                      onChange={(e) =>
                        setCommentMap((m) => ({ ...m, [item.id]: e.target.value }))
                      }
                    />
                  </div>
                </div>
                <Button size="sm" onClick={() => submitGrade(item)}>
                  {item.gradedAt ? "Update Grade (Audited)" : "Save Grade"}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
