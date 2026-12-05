"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { Clock, Flag, CheckCircle2, HelpCircle, ChevronLeft, ChevronRight, Send, AlertTriangle } from "lucide-react";
import { formatDuration, formatLabel, cn } from "@/lib/utils";
import { MathText } from "@/components/quiz/MathText";
import { Modal } from "@/components/ui/Modal";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, Textarea } from "@/components/ui/primitives";

interface PlayQuestion {
  id: string;
  orderIndex: number;
  sectionName?: string | null;
  categoryName?: string;
  difficulty?: string;
  questionType: string;
  questionText: string;
  options?: Array<{ id: string; text: string }> | null;
  hint?: string | null;
  codeSnippet?: string | null;
  codeLanguage?: string | null;
  mathNotation?: string | null;
  maxMarks: number;
  selectedAnswer: unknown;
  isFlagged: boolean;
}

interface AttemptMeta {
  id: string;
  title: string;
  mode: string;
  status: string;
  remainingSeconds: number | null;
  totalQuestions: number;
  livesRemaining?: number | null;
}

export default function QuizPlayPage() {
  const params = useParams<{ attemptId: string }>();
  const router = useRouter();
  const attemptId = params.attemptId;

  const [attempt, setAttempt] = useState<AttemptMeta | null>(null);
  const [questions, setQuestions] = useState<PlayQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [remainingSec, setRemainingSec] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [practiceFeedback, setPracticeFeedback] = useState<{
    isCorrect: boolean | null;
    explanation: string | null;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const autoSubmittedRef = useRef(false);

  const loadAttempt = useCallback(async () => {
    const res = await fetch(`/api/attempts/${attemptId}`);
    const json = await res.json();
    if (!res.ok) {
      toast.error(json?.error?.message ?? "Unable to load attempt.");
      router.push("/user/dashboard");
      return;
    }
    const att = json.data.attempt as AttemptMeta;
    if (att.status !== "IN_PROGRESS") {
      router.replace(`/user/results/${attemptId}`);
      return;
    }
    setAttempt(att);
    setQuestions(json.data.questions);
    setRemainingSec(att.remainingSeconds);
  }, [attemptId, router]);

  useEffect(() => {
    void loadAttempt();
  }, [loadAttempt]);

  const handleSubmit = useCallback(
    async (isAuto = false) => {
      if (submitting) return;
      setSubmitting(true);
      try {
        const res = await fetch(`/api/attempts/${attemptId}/submit`, {
          method: "POST",
        });
        const json = await res.json();
        if (!res.ok) {
          toast.error(json?.error?.message ?? "Submission failed.");
          setSubmitting(false);
          return;
        }
        toast.success(isAuto ? "Time expired — attempt finalized." : "Attempt submitted!");
        router.replace(`/user/results/${attemptId}`);
      } catch {
        toast.error("Network error during submission.");
        setSubmitting(false);
      }
    },
    [attemptId, router, submitting]
  );

  // Server-synced countdown timer
  useEffect(() => {
    if (remainingSec === null) return;
    if (remainingSec <= 0 && !autoSubmittedRef.current) {
      autoSubmittedRef.current = true;
      void handleSubmit(true);
      return;
    }
    const timer = setInterval(() => {
      setRemainingSec((s) => (s !== null && s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [remainingSec, handleSubmit]);

  const currentQ = questions[currentIndex];

  const saveAnswer = useCallback(
    async (qId: string, selectedAnswer: unknown, checkAnswer = false) => {
      setQuestions((prev) =>
        prev.map((q) => (q.id === qId ? { ...q, selectedAnswer } : q))
      );
      setSaving(true);
      try {
        const res = await fetch(`/api/attempts/${attemptId}/answer`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ attemptQuestionId: qId, selectedAnswer, checkAnswer }),
        });
        const json = await res.json();
        if (res.ok && json?.data) {
          if (json.data.practiceFeedback) {
            setPracticeFeedback(json.data.practiceFeedback);
          }
          if (typeof json.data.livesRemaining === "number") {
            setAttempt((a) => (a ? { ...a, livesRemaining: json.data.livesRemaining } : a));
          }
          if (json.data.survivalEnded) {
            toast.error("All survival lives exhausted — attempt finalized.");
            router.replace(`/user/results/${attemptId}`);
          }
        }
      } finally {
        setSaving(false);
      }
    },
    [attemptId, router]
  );

  const toggleFlag = useCallback(
    async (q: PlayQuestion) => {
      const nextFlag = !q.isFlagged;
      setQuestions((prev) =>
        prev.map((item) => (item.id === q.id ? { ...item, isFlagged: nextFlag } : item))
      );
      await fetch(`/api/attempts/${attemptId}/answer`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attemptQuestionId: q.id, isFlagged: nextFlag }),
      });
    },
    [attemptId]
  );

  // Accessible keyboard shortcuts (ArrowLeft / ArrowRight, 1-4 / A-D for options, F to flag)
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (showSubmitModal || e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (e.key === "ArrowRight") {
        setCurrentIndex((i) => Math.min(questions.length - 1, i + 1));
        setShowHint(false);
        setPracticeFeedback(null);
      } else if (e.key === "ArrowLeft") {
        setCurrentIndex((i) => Math.max(0, i - 1));
        setShowHint(false);
        setPracticeFeedback(null);
      } else if ((e.key === "f" || e.key === "F") && currentQ) {
        e.preventDefault();
        void toggleFlag(currentQ);
      } else if (currentQ?.options && currentQ.options.length > 0) {
        const lower = e.key.toLowerCase();
        const numIdx = ["1", "2", "3", "4"].indexOf(lower);
        const letterIdx = ["a", "b", "c", "d"].indexOf(lower);
        const optIdx = numIdx >= 0 ? numIdx : letterIdx;
        if (optIdx >= 0 && optIdx < currentQ.options.length) {
          const opt = currentQ.options[optIdx]!;
          if (currentQ.questionType === "MULTIPLE_CHOICE") {
            const selectedArr = Array.isArray(currentQ.selectedAnswer)
              ? (currentQ.selectedAnswer as string[])
              : [];
            const next = selectedArr.includes(opt.id)
              ? selectedArr.filter((x) => x !== opt.id)
              : [...selectedArr, opt.id];
            void saveAnswer(currentQ.id, next);
          } else {
            void saveAnswer(currentQ.id, opt.id);
          }
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [questions.length, currentQ, saveAnswer, toggleFlag, showSubmitModal]);

  // Transparent focus-loss logging for formal examinations (disclosed, never auto-penalizes)
  useEffect(() => {
    if (!attempt || attempt.mode !== "EXAMINATION") return;
    function onVisibilityChange() {
      const activeQ = questions[currentIndex];
      if (document.hidden && activeQ) {
        void fetch(`/api/attempts/${attemptId}/answer`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ attemptQuestionId: activeQ.id, focusLossIncrement: 1 }),
        });
      }
    }
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [attempt, attemptId, currentIndex, questions]);

  if (!attempt || !currentQ) {
    return <div className="py-16 text-center text-sm text-muted-foreground">Loading assessment...</div>;
  }

  const answeredCount = questions.filter(
    (q) => q.selectedAnswer !== null && q.selectedAnswer !== undefined && q.selectedAnswer !== ""
  ).length;
  const unansweredCount = questions.length - answeredCount;
  const flaggedCount = questions.filter((q) => q.isFlagged).length;

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-4">
        <div>
          <h1 className="text-base font-bold">{attempt.title}</h1>
          <p className="text-xs text-muted-foreground">
            Question {currentIndex + 1} of {questions.length} · {answeredCount} answered ·{" "}
            {saving ? "Saving..." : "Progress synced"}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {attempt.mode === "SURVIVAL" && typeof attempt.livesRemaining === "number" ? (
            <Badge variant={attempt.livesRemaining <= 1 ? "destructive" : "warning"}>
              Lives: {attempt.livesRemaining} / 3
            </Badge>
          ) : null}
          {remainingSec !== null ? (
            <div
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 font-mono text-sm font-semibold",
                remainingSec <= 60
                  ? "border-destructive bg-destructive/10 text-destructive"
                  : "border-border bg-background"
              )}
            >
              <Clock className="h-4 w-4" />
              {formatDuration(remainingSec)}
            </div>
          ) : (
            <Badge variant="secondary">Untimed</Badge>
          )}
          <Button
            size="sm"
            onClick={() => setShowSubmitModal(true)}
            disabled={submitting}
          >
            <Send className="h-3.5 w-3.5" />
            {submitting ? "Submitting..." : "Submit"}
          </Button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full bg-primary transition-all"
          style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Main Question Card */}
        <Card className="lg:col-span-8">
          <CardHeader className="flex flex-row items-start justify-between gap-2">
            <div className="space-y-1">
              <div className="flex flex-wrap gap-1.5">
                {currentQ.sectionName ? <Badge>{currentQ.sectionName}</Badge> : null}
                {currentQ.categoryName ? <Badge variant="secondary">{currentQ.categoryName}</Badge> : null}
                {currentQ.difficulty ? <Badge variant="outline">{formatLabel(currentQ.difficulty)}</Badge> : null}
                <Badge variant="outline">{currentQ.maxMarks} mark{currentQ.maxMarks === 1 ? "" : "s"}</Badge>
              </div>
              <CardTitle className="pt-2 text-lg leading-relaxed">
                {currentQ.questionText}
              </CardTitle>
            </div>
            <Button
              type="button"
              size="icon"
              variant={currentQ.isFlagged ? "default" : "outline"}
              onClick={() => toggleFlag(currentQ)}
              title="Flag for review"
            >
              <Flag className="h-4 w-4" />
            </Button>
          </CardHeader>

          <CardContent className="space-y-4">
            {currentQ.mathNotation ? (
              <MathText latex={currentQ.mathNotation} displayMode />
            ) : null}

            {currentQ.codeSnippet ? (
              <pre className="overflow-x-auto rounded-md border border-border bg-zinc-950 p-4 font-mono text-xs text-zinc-100">
                <code>{currentQ.codeSnippet}</code>
              </pre>
            ) : null}

            {/* Answer Controls by QuestionType */}
            {currentQ.options && currentQ.options.length > 0 ? (
              <div className="space-y-2.5">
                {currentQ.options.map((opt) => {
                  const isMulti = currentQ.questionType === "MULTIPLE_CHOICE";
                  const selectedArr = Array.isArray(currentQ.selectedAnswer)
                    ? (currentQ.selectedAnswer as string[])
                    : [];
                  const isSelected = isMulti
                    ? selectedArr.includes(opt.id)
                    : String(currentQ.selectedAnswer ?? "") === opt.id;

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        if (isMulti) {
                          const next = isSelected
                            ? selectedArr.filter((x) => x !== opt.id)
                            : [...selectedArr, opt.id];
                          void saveAnswer(currentQ.id, next);
                        } else {
                          void saveAnswer(currentQ.id, opt.id);
                        }
                      }}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-lg border p-3.5 text-left text-sm transition-colors",
                        isSelected
                          ? "border-primary bg-primary/10 font-medium text-foreground"
                          : "border-border bg-background hover:bg-muted"
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs font-semibold",
                          isSelected
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-card"
                        )}
                      >
                        {opt.id}
                      </span>
                      <span className="flex-1">{opt.text}</span>
                      {isSelected ? <CheckCircle2 className="h-4 w-4 text-primary" /> : null}
                    </button>
                  );
                })}
              </div>
            ) : currentQ.questionType === "DESCRIPTIVE" ? (
              <Textarea
                rows={6}
                placeholder="Write your detailed answer here (will be reviewed by an examiner)..."
                value={String(currentQ.selectedAnswer ?? "")}
                onChange={(e) => void saveAnswer(currentQ.id, e.target.value)}
              />
            ) : (
              <Input
                type={currentQ.questionType === "NUMERICAL" ? "number" : "text"}
                step="any"
                placeholder={
                  currentQ.questionType === "NUMERICAL"
                    ? "Enter numeric value..."
                    : "Type your answer..."
                }
                value={String(currentQ.selectedAnswer ?? "")}
                onChange={(e) => void saveAnswer(currentQ.id, e.target.value)}
              />
            )}

            {currentQ.hint ? (
              <div>
                <button
                  type="button"
                  onClick={() => setShowHint((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                  <HelpCircle className="h-3.5 w-3.5" /> {showHint ? "Hide Hint" : "Show Hint"}
                </button>
                {showHint ? (
                  <p className="mt-1.5 rounded-md bg-accent p-3 text-xs text-accent-foreground">
                    {currentQ.hint}
                  </p>
                ) : null}
              </div>
            ) : null}

            {attempt.mode === "PRACTICE" ? (
              <div className="space-y-2">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={currentQ.selectedAnswer === null || currentQ.selectedAnswer === undefined}
                  onClick={() => void saveAnswer(currentQ.id, currentQ.selectedAnswer, true)}
                >
                  Check Answer (Practice Mode)
                </Button>
                {practiceFeedback ? (
                  <div
                    className={cn(
                      "rounded-md border p-3 text-xs",
                      practiceFeedback.isCorrect
                        ? "border-success/40 bg-success/10 text-success"
                        : "border-destructive/40 bg-destructive/10 text-destructive"
                    )}
                  >
                    <p className="font-semibold">
                      {practiceFeedback.isCorrect ? "Correct!" : "Incorrect — review explanation below."}
                    </p>
                    {practiceFeedback.explanation ? (
                      <p className="mt-1 text-foreground">{practiceFeedback.explanation}</p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}

            <div className="flex items-center justify-between border-t border-border pt-4">
              <Button
                type="button"
                variant="outline"
                disabled={currentIndex === 0}
                onClick={() => {
                  setCurrentIndex((i) => Math.max(0, i - 1));
                  setShowHint(false);
                  setPracticeFeedback(null);
                }}
              >
                <ChevronLeft className="h-4 w-4" /> Previous
              </Button>
              <Button
                type="button"
                disabled={currentIndex === questions.length - 1}
                onClick={() => {
                  setCurrentIndex((i) => Math.min(questions.length - 1, i + 1));
                  setShowHint(false);
                  setPracticeFeedback(null);
                }}
              >
                Next <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Question Navigator */}
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle className="text-sm">Question Navigator</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-5 gap-2">
              {questions.map((q, idx) => {
                const answered =
                  q.selectedAnswer !== null &&
                  q.selectedAnswer !== undefined &&
                  q.selectedAnswer !== "";
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      setCurrentIndex(idx);
                      setShowHint(false);
                      setPracticeFeedback(null);
                    }}
                    className={cn(
                      "relative flex h-9 items-center justify-center rounded-md border text-xs font-medium",
                      idx === currentIndex
                        ? "border-primary bg-primary text-primary-foreground"
                        : answered
                          ? "border-success/40 bg-success/15 text-success"
                          : "border-border bg-background hover:bg-muted"
                    )}
                  >
                    {idx + 1}
                    {q.isFlagged ? (
                      <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-warning" />
                    ) : null}
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap gap-3 text-[11px] text-muted-foreground">
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded bg-success/40" /> Answered
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded bg-warning" /> Flagged
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded border border-border" /> Unanswered
              </span>
            </div>
            <div className="border-t border-border pt-3 text-[11px] text-muted-foreground">
              <p className="font-medium text-foreground">Keyboard Shortcuts</p>
              <p className="mt-1">
                <kbd className="rounded border border-border bg-muted px-1">←</kbd>{" "}
                <kbd className="rounded border border-border bg-muted px-1">→</kbd> Navigate ·{" "}
                <kbd className="rounded border border-border bg-muted px-1">A–D</kbd> /{" "}
                <kbd className="rounded border border-border bg-muted px-1">1–4</kbd> Answer ·{" "}
                <kbd className="rounded border border-border bg-muted px-1">F</kbd> Flag
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Modal
        open={showSubmitModal}
        onClose={() => setShowSubmitModal(false)}
        title="Submit Assessment?"
        description="Once submitted, your answers are finalized and graded on the server."
        size="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setShowSubmitModal(false)}>
              Continue Working
            </Button>
            <Button
              size="sm"
              disabled={submitting}
              onClick={() => {
                setShowSubmitModal(false);
                void handleSubmit(false);
              }}
            >
              <Send className="h-3.5 w-3.5" />
              {submitting ? "Submitting..." : "Submit Assessment"}
            </Button>
          </>
        }
      >
        <div className="space-y-3 text-sm">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg border border-border bg-muted/40 p-3">
              <p className="text-lg font-bold text-success">{answeredCount}</p>
              <p className="text-[11px] text-muted-foreground">Answered</p>
            </div>
            <div className="rounded-lg border border-border bg-muted/40 p-3">
              <p className={cn("text-lg font-bold", unansweredCount > 0 ? "text-warning" : "text-foreground")}>
                {unansweredCount}
              </p>
              <p className="text-[11px] text-muted-foreground">Unanswered</p>
            </div>
            <div className="rounded-lg border border-border bg-muted/40 p-3">
              <p className="text-lg font-bold text-primary">{flaggedCount}</p>
              <p className="text-[11px] text-muted-foreground">Flagged</p>
            </div>
          </div>
          {unansweredCount > 0 ? (
            <div className="flex items-start gap-2 rounded-md border border-warning/40 bg-warning/10 p-3 text-xs text-warning">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                You still have {unansweredCount} unanswered question{unansweredCount === 1 ? "" : "s"}. You can return to review them or submit now.
              </span>
            </div>
          ) : null}
        </div>
      </Modal>
    </div>
  );
}
