"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { CheckCircle2, XCircle, MinusCircle, Printer, Lock, Flag } from "lucide-react";
import { toast } from "sonner";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { formatDuration, formatLabel, formatAnswerValue } from "@/lib/utils";
import { MathText } from "@/components/quiz/MathText";
import { Modal } from "@/components/ui/Modal";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Label, Select, StatCard, Textarea } from "@/components/ui/primitives";

interface ResultQuestion {
  id: string;
  questionId?: string | null;
  orderIndex: number;
  categoryName?: string;
  difficulty?: string;
  questionText: string;
  options?: Array<{ id: string; text: string }> | null;
  codeSnippet?: string | null;
  mathNotation?: string | null;
  selectedAnswer: unknown;
  correctAnswer?: unknown;
  explanation?: string | null;
  isCorrect?: boolean | null;
  isFlagged: boolean;
  marksAwarded?: number;
  maxMarks: number;
  examinerComment?: string | null;
}

interface ResultAttempt {
  id: string;
  title: string;
  mode: string;
  status: string;
  totalQuestions: number;
  answeredCount: number;
  correctCount: number | null;
  incorrectCount: number | null;
  skippedCount: number | null;
  rawScore: number | null;
  maxScore: number | null;
  percentage: number | null;
  accuracy: number | null;
  passed: boolean | null;
  grade: string | null;
  timeSpentSec: number;
  xpAwarded: number;
  resultsPendingPublication: boolean;
}

export default function AttemptResultsPage() {
  const params = useParams<{ attemptId: string }>();
  const [attempt, setAttempt] = useState<ResultAttempt | null>(null);
  const [questions, setQuestions] = useState<ResultQuestion[]>([]);
  const [tab, setTab] = useState<"qa" | "stats">("qa");
  const [filter, setFilter] = useState<"all" | "correct" | "incorrect" | "unanswered" | "flagged">("all");
  const [reportTarget, setReportTarget] = useState<{ questionId: string; questionText: string } | null>(null);
  const [reportReason, setReportReason] = useState("Incorrect answer key");
  const [reportDetails, setReportDetails] = useState("");
  const [submittingReport, setSubmittingReport] = useState(false);

  useEffect(() => {
    fetch(`/api/attempts/${params.attemptId}`)
      .then((r) => r.json())
      .then((j) => {
        if (j?.data) {
          setAttempt(j.data.attempt);
          setQuestions(j.data.questions ?? []);
        }
      });
  }, [params.attemptId]);

  if (!attempt) {
    return <div className="py-16 text-center text-sm text-muted-foreground">Loading results...</div>;
  }

  if (attempt.resultsPendingPublication) {
    return (
      <div className="mx-auto max-w-xl py-12">
        <Card>
          <CardHeader className="text-center">
            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-warning/15 text-warning">
              <Lock className="h-6 w-6" />
            </div>
            <CardTitle>Examination Submitted — Results Pending Publication</CardTitle>
            <CardDescription>
              Your responses for <strong>{attempt.title}</strong> ({attempt.answeredCount}/
              {attempt.totalQuestions} answered) have been securely recorded. Scores and answer
              explanations will become visible once the administrator completes grading and
              publishes results.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center gap-3">
            <Link href="/user/examinations" className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground">
              Back to Examinations
            </Link>
            <Link href="/user/dashboard" className="inline-flex h-10 items-center rounded-md border border-border px-4 text-sm font-medium">
              Dashboard
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const filteredQuestions = questions.filter((q) => {
    if (filter === "correct") return q.isCorrect === true;
    if (filter === "incorrect") return q.isCorrect === false && q.selectedAnswer !== null;
    if (filter === "unanswered") return q.selectedAnswer === null || q.selectedAnswer === "";
    if (filter === "flagged") return q.isFlagged;
    return true;
  });

  // Category breakdown for Stats Tab
  const catMap = new Map<string, { category: string; correct: number; total: number }>();
  for (const q of questions) {
    const key = q.categoryName ?? "General";
    const cur = catMap.get(key) ?? { category: key, correct: 0, total: 0 };
    cur.total += 1;
    if (q.isCorrect) cur.correct += 1;
    catMap.set(key, cur);
  }
  const chartData = Array.from(catMap.values()).map((c) => ({
    category: c.category,
    accuracy: c.total > 0 ? Math.round((c.correct / c.total) * 100) : 0,
  }));

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">{attempt.title}</h1>
            <Badge variant={attempt.passed ? "success" : "destructive"}>
              {attempt.passed ? "Passed" : "Needs Review"} · Grade {attempt.grade}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Server-verified score · +{attempt.xpAwarded} XP earned · Completed in{" "}
            {formatDuration(attempt.timeSpentSec)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-3.5 w-3.5" /> Print / Save PDF
          </Button>
          <Link
            href="/user/quizzes"
            className="inline-flex h-8 items-center rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground"
          >
            Start New Quiz
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Final Percentage"
          value={`${(attempt.percentage ?? 0).toFixed(1)}%`}
          subtext={`${attempt.rawScore} / ${attempt.maxScore} marks`}
        />
        <StatCard
          label="Correct Answers"
          value={`${attempt.correctCount ?? 0} / ${attempt.totalQuestions}`}
          subtext={`${attempt.incorrectCount ?? 0} wrong · ${attempt.skippedCount ?? 0} skipped`}
        />
        <StatCard
          label="Answer Accuracy"
          value={`${(attempt.accuracy ?? 0).toFixed(1)}%`}
          subtext={`Among ${attempt.answeredCount} answered`}
        />
        <StatCard
          label="Time Taken"
          value={formatDuration(attempt.timeSpentSec)}
          subtext={`Avg ${Math.round(attempt.timeSpentSec / Math.max(1, attempt.totalQuestions))}s / question`}
        />
      </div>

      {/* Q&A and Stats Tabs */}
      <div className="flex gap-2 border-b border-border pb-2">
        <Button size="sm" variant={tab === "qa" ? "default" : "ghost"} onClick={() => setTab("qa")}>
          Q&amp;A Review ({questions.length})
        </Button>
        <Button size="sm" variant={tab === "stats" ? "default" : "ghost"} onClick={() => setTab("stats")}>
          Stats &amp; Charts
        </Button>
      </div>

      {tab === "qa" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(["all", "correct", "incorrect", "unanswered", "flagged"] as const).map((f) => (
              <Button
                key={f}
                size="sm"
                variant={filter === f ? "secondary" : "outline"}
                onClick={() => setFilter(f)}
                className="capitalize"
              >
                {f}
              </Button>
            ))}
          </div>

          {filteredQuestions.map((q) => (
            <Card key={q.id}>
              <CardHeader className="flex flex-row items-start justify-between gap-3 pb-2">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>Q{q.orderIndex + 1}</span>
                    {q.categoryName ? <Badge variant="secondary">{q.categoryName}</Badge> : null}
                    {q.difficulty ? <Badge variant="outline">{formatLabel(q.difficulty)}</Badge> : null}
                  </div>
                  <CardTitle className="text-base">{q.questionText}</CardTitle>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {q.isCorrect === true ? (
                    <CheckCircle2 className="h-5 w-5 text-success" />
                  ) : q.selectedAnswer === null ? (
                    <MinusCircle className="h-5 w-5 text-muted-foreground" />
                  ) : (
                    <XCircle className="h-5 w-5 text-destructive" />
                  )}
                  <span className="font-mono text-xs font-semibold">
                    {q.marksAwarded ?? 0}/{q.maxMarks}
                  </span>
                </div>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {q.mathNotation ? <MathText latex={q.mathNotation} displayMode /> : null}
                {q.codeSnippet ? (
                  <pre className="overflow-x-auto rounded-md border border-border bg-zinc-950 p-3 font-mono text-xs text-zinc-100">
                    <code>{q.codeSnippet}</code>
                  </pre>
                ) : null}
                <p>
                  <span className="text-muted-foreground">Your Answer: </span>
                  <span className="font-medium">
                    {formatAnswerValue(q.selectedAnswer, q.options)}
                  </span>
                </p>
                <p>
                  <span className="text-muted-foreground">Correct Answer: </span>
                  <span className="font-medium text-success">
                    {formatAnswerValue(q.correctAnswer, q.options)}
                  </span>
                </p>
                {q.explanation ? (
                  <p className="rounded-md bg-muted/60 p-3 text-xs text-muted-foreground">
                    <strong className="text-foreground">Explanation: </strong>
                    {q.explanation}
                  </p>
                ) : null}
                {q.examinerComment ? (
                  <p className="rounded-md border border-primary/30 bg-primary/5 p-3 text-xs">
                    <strong>Examiner Feedback: </strong>
                    {q.examinerComment}
                  </p>
                ) : null}
                {q.questionId ? (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setReportTarget({ questionId: q.questionId!, questionText: q.questionText });
                        setReportReason("Incorrect answer key");
                        setReportDetails("");
                      }}
                      className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive"
                    >
                      <Flag className="h-3 w-3" /> Report Question
                    </button>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Category Accuracy Breakdown</CardTitle>
            <CardDescription>Accuracy percentage per subject in this assessment.</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="category" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="accuracy" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      <Modal
        open={Boolean(reportTarget)}
        onClose={() => setReportTarget(null)}
        title="Report Question Issue"
        description="Help us improve question accuracy — reports are routed directly to administrators."
        size="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setReportTarget(null)}>
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={submittingReport}
              onClick={async () => {
                if (!reportTarget) return;
                setSubmittingReport(true);
                try {
                  const res = await fetch("/api/user/reports", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      questionId: reportTarget.questionId,
                      reason: reportReason,
                      details: reportDetails.trim() || undefined,
                    }),
                  });
                  if (res.ok) {
                    toast.success("Question reported for moderation review.");
                    setReportTarget(null);
                  } else {
                    toast.error("Unable to submit report.");
                  }
                } finally {
                  setSubmittingReport(false);
                }
              }}
            >
              {submittingReport ? "Submitting..." : "Submit Report"}
            </Button>
          </>
        }
      >
        <div className="space-y-3.5 text-sm">
          {reportTarget ? (
            <p className="line-clamp-2 rounded-md bg-muted/60 p-2.5 text-xs text-muted-foreground">
              {reportTarget.questionText}
            </p>
          ) : null}
          <div className="space-y-1.5">
            <Label>Issue Category</Label>
            <Select value={reportReason} onChange={(e) => setReportReason(e.target.value)}>
              <option value="Incorrect answer key">Incorrect answer key</option>
              <option value="Typo or formatting error">Typo or formatting error</option>
              <option value="Ambiguous wording">Ambiguous wording</option>
              <option value="Explanation needs improvement">Explanation needs improvement</option>
              <option value="Other issue">Other issue</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Additional Details (optional)</Label>
            <Textarea
              rows={3}
              placeholder="Explain what looks incorrect or unclear..."
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
