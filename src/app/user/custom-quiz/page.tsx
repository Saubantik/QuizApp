"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Play, Sparkles } from "lucide-react";
import { formatLabel } from "@/lib/utils";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Label, Select } from "@/components/ui/primitives";

interface CategoryOpt {
  id: string;
  name: string;
}

const PRESETS = [
  { name: "Quick Quiz", questionCount: 5, timeLimitSec: 300, mode: "CLASSIC", difficulty: "" },
  { name: "General Practice", questionCount: 10, timeLimitSec: 0, mode: "PRACTICE", difficulty: "" },
  { name: "Exam Preparation", questionCount: 20, timeLimitSec: 1200, mode: "CLASSIC", difficulty: "MEDIUM" },
  { name: "Hard Challenge", questionCount: 10, timeLimitSec: 600, mode: "CLASSIC", difficulty: "HARD" },
  { name: "Speed Test", questionCount: 10, timeLimitSec: 180, mode: "SPEED", difficulty: "EASY" },
  { name: "Review Mistakes", questionCount: 10, timeLimitSec: 0, mode: "REVIEW_MISTAKES", difficulty: "" },
];

export default function CustomQuizBuilderPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<CategoryOpt[]>([]);
  const [categoryId, setCategoryId] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [mode, setMode] = useState("CLASSIC");
  const [questionCount, setQuestionCount] = useState(10);
  const [timeLimitMin, setTimeLimitMin] = useState(10);
  const [negativeMarking, setNegativeMarking] = useState(false);
  const [availableCount, setAvailableCount] = useState<number | null>(null);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    fetch("/api/categories")
      .then((r) => r.json())
      .then((j) => {
        if (j?.data?.categories) setCategories(j.data.categories);
      });
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (categoryId) params.set("categoryIds", categoryId);
    if (difficulty) params.set("difficulty", difficulty);
    fetch(`/api/quizzes/pool-count?${params.toString()}`)
      .then((r) => r.json())
      .then((j) => {
        if (typeof j?.data?.availableCount === "number") {
          setAvailableCount(j.data.availableCount);
        }
      });
  }, [categoryId, difficulty]);

  function applyPreset(p: (typeof PRESETS)[number]) {
    setQuestionCount(p.questionCount);
    setTimeLimitMin(Math.round(p.timeLimitSec / 60));
    setMode(p.mode);
    setDifficulty(p.difficulty);
    toast.info(`Preset "${p.name}" applied.`);
  }

  async function handleStart(e: React.FormEvent) {
    e.preventDefault();
    setStarting(true);
    try {
      const res = await fetch("/api/attempts/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customConfig: {
            categoryIds: categoryId ? [categoryId] : [],
            difficulty: difficulty || null,
            questionCount,
            timeLimitSec: mode === "PRACTICE" || mode === "REVIEW_MISTAKES" ? 0 : timeLimitMin * 60,
            mode,
            negativeMarking,
            randomizeQuestions: true,
            randomizeOptions: true,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error?.message ?? "Unable to start custom quiz.");
        return;
      }
      router.push(`/user/play/${json.data.attemptId}`);
    } finally {
      setStarting(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Custom Quiz Builder</h1>
        <p className="text-sm text-muted-foreground">
          Configure category, difficulty, mode, and timer. The backend verifies question pool availability before starting.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <Button key={p.name} type="button" size="sm" variant="outline" onClick={() => applyPreset(p)}>
            <Sparkles className="h-3.5 w-3.5 text-primary" /> {p.name}
          </Button>
        ))}
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Quiz Configuration</CardTitle>
            <CardDescription>All questions are drawn from QuizApp&apos;s verified question bank.</CardDescription>
          </div>
          {availableCount !== null && mode !== "REVIEW_MISTAKES" ? (
            <Badge variant={availableCount >= questionCount ? "success" : "warning"}>
              {availableCount.toLocaleString()} eligible questions
            </Badge>
          ) : null}
        </CardHeader>
        <CardContent>
          <form onSubmit={handleStart} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                  <option value="">All Categories (Mixed)</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Difficulty</Label>
                <Select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
                  <option value="">Mixed Difficulty</option>
                  {["BEGINNER", "EASY", "MEDIUM", "HARD", "EXPERT"].map((d) => (
                    <option key={d} value={d}>{formatLabel(d)}</option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Quiz Mode</Label>
                <Select value={mode} onChange={(e) => setMode(e.target.value)}>
                  <option value="CLASSIC">Classic Mode</option>
                  <option value="PRACTICE">Practice Mode (Untimed)</option>
                  <option value="SPEED">Speed Challenge</option>
                  <option value="SURVIVAL">Survival Mode (3 Lives)</option>
                  <option value="ADAPTIVE">Adaptive Mode</option>
                  <option value="REVIEW_MISTAKES">Review Mistakes</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Number of Questions</Label>
                <Input
                  type="number"
                  min={1}
                  max={50}
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Duration (minutes, 0 = untimed)</Label>
                <Input
                  type="number"
                  min={0}
                  max={120}
                  value={timeLimitMin}
                  disabled={mode === "PRACTICE" || mode === "REVIEW_MISTAKES"}
                  onChange={(e) => setTimeLimitMin(Number(e.target.value))}
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              <input
                type="checkbox"
                checked={negativeMarking}
                onChange={(e) => setNegativeMarking(e.target.checked)}
                className="h-4 w-4 rounded"
              />
              Enable negative marking for incorrect answers (where configured on questions)
            </label>

            <Button type="submit" size="lg" disabled={starting} className="w-full sm:w-auto">
              <Play className="h-4 w-4" />
              {starting ? "Generating Quiz..." : "Start Custom Quiz"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
