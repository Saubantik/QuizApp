"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { formatLabel } from "@/lib/utils";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Label, Select, Textarea } from "@/components/ui/primitives";

interface MyQuiz {
  id: string;
  title: string;
  description: string | null;
  difficulty: string | null;
  questionCount: number;
  moderationStatus: string;
  publicationStatus: string;
  category: { name: string } | null;
}

export default function CreateCommunityQuizPage() {
  const [categories, setCategories] = useState<Array<{ id: string; name: string }>>([]);
  const [quizzes, setQuizzes] = useState<MyQuiz[]>([]);
  const [form, setForm] = useState({
    title: "",
    description: "",
    categoryId: "",
    difficulty: "MEDIUM",
    questionCount: "10",
    timeLimitMin: "10",
  });

  async function load() {
    const [cRes, qRes] = await Promise.all([
      fetch("/api/categories"),
      fetch("/api/user/community-quizzes"),
    ]);
    const [cj, qj] = await Promise.all([cRes.json(), qRes.json()]);
    if (cRes.ok) setCategories(cj.data.categories);
    if (qRes.ok) setQuizzes(qj.data.quizzes);
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/user/community-quizzes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: form.title,
        description: form.description,
        categoryId: form.categoryId || null,
        difficulty: form.difficulty,
        questionCount: Number(form.questionCount),
        timeLimitSec: Number(form.timeLimitMin) * 60,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json?.error?.message ?? "Unable to submit community quiz.");
      return;
    }
    toast.success("Community quiz submitted for administrator moderation!");
    setForm((f) => ({ ...f, title: "", description: "" }));
    void load();
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Community Quiz Studio</h1>
        <p className="text-sm text-muted-foreground">
          Create and submit community quizzes. All public community quizzes pass administrator moderation before appearing in Explore Quizzes.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Submit a Community Quiz</CardTitle>
          <CardDescription>
            Community quizzes are kept separate from verified official questions and exams.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Quiz Title</Label>
                <Input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. Operating Systems Deadlocks Study Set"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select
                  value={form.categoryId}
                  onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                >
                  <option value="">Mixed Categories</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Describe what learners will practice in this quiz..."
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Difficulty</Label>
                <Select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>
                  {["BEGINNER", "EASY", "MEDIUM", "HARD", "EXPERT"].map((d) => (
                    <option key={d} value={d}>{formatLabel(d)}</option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Questions</Label>
                <Input type="number" min={3} max={30} value={form.questionCount} onChange={(e) => setForm({ ...form, questionCount: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Duration (min)</Label>
                <Input type="number" min={1} max={60} value={form.timeLimitMin} onChange={(e) => setForm({ ...form, timeLimitMin: e.target.value })} />
              </div>
            </div>

            <Button type="submit">Submit for Moderation</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>My Submitted Community Quizzes ({quizzes.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {quizzes.length === 0 ? (
            <p className="text-sm text-muted-foreground">You have not created any community quizzes yet.</p>
          ) : (
            quizzes.map((q) => (
              <div key={q.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3 text-sm">
                <div>
                  <p className="font-medium">{q.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {q.category?.name ?? "Mixed"} · {q.questionCount} questions{q.difficulty ? ` · ${formatLabel(q.difficulty)}` : ""}
                  </p>
                </div>
                <div className="flex gap-1.5">
                  <Badge variant={q.moderationStatus === "APPROVED" ? "success" : q.moderationStatus === "REJECTED" ? "destructive" : "warning"}>
                    {formatLabel(q.moderationStatus)}
                  </Badge>
                  <Badge variant="outline">{formatLabel(q.publicationStatus)}</Badge>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
