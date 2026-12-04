"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { formatLabel } from "@/lib/utils";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, Label, Select, Textarea } from "@/components/ui/primitives";

interface QuizRow {
  id: string;
  title: string;
  mode: string;
  difficulty: string | null;
  questionCount: number;
  timeLimitSec: number;
  publicationStatus: string;
  category: { name: string } | null;
  _count: { attempts: number };
}

export default function AdminQuizzesPage() {
  const [quizzes, setQuizzes] = useState<QuizRow[]>([]);
  const [categories, setCategories] = useState<Array<{ id: string; name: string }>>([]);
  const [form, setForm] = useState({
    title: "",
    description: "",
    categoryId: "",
    difficulty: "",
    mode: "CLASSIC",
    questionCount: "10",
    timeLimitSec: "600",
    passingPercent: "60",
  });

  async function load() {
    const [qRes, cRes] = await Promise.all([
      fetch("/api/admin/quizzes"),
      fetch("/api/admin/categories"),
    ]);
    const [qj, cj] = await Promise.all([qRes.json(), cRes.json()]);
    if (qRes.ok) setQuizzes(qj.data.quizzes);
    if (cRes.ok) setCategories(cj.data.categories);
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/quizzes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: form.title,
        description: form.description,
        categoryId: form.categoryId || null,
        difficulty: form.difficulty || null,
        mode: form.mode,
        questionCount: Number(form.questionCount),
        timeLimitSec: Number(form.timeLimitSec),
        passingPercent: Number(form.passingPercent),
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json?.error?.message ?? "Failed to create quiz.");
      return;
    }
    toast.success("Official quiz created & published.");
    setForm((f) => ({ ...f, title: "", description: "" }));
    void load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Official Quiz Management</h1>
        <p className="text-sm text-muted-foreground">
          Create and publish official quizzes using QuizApp&apos;s verified question bank.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Create Official Quiz</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Quiz Title</Label>
                <Input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. DBMS Normalization Challenge"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Category (optional = mixed)</Label>
                <Select
                  value={form.categoryId}
                  onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                >
                  <option value="">All / Mixed Categories</option>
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
                placeholder="Brief summary of topics covered..."
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-4">
              <div className="space-y-1.5">
                <Label>Mode</Label>
                <Select value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })}>
                  {["CLASSIC", "PRACTICE", "SPEED", "SURVIVAL", "ADAPTIVE"].map((m) => (
                    <option key={m} value={m}>{formatLabel(m)}</option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Questions</Label>
                <Input type="number" min={1} max={100} value={form.questionCount} onChange={(e) => setForm({ ...form, questionCount: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Time Limit (sec, 0=none)</Label>
                <Input type="number" min={0} value={form.timeLimitSec} onChange={(e) => setForm({ ...form, timeLimitSec: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Passing %</Label>
                <Input type="number" min={1} max={100} value={form.passingPercent} onChange={(e) => setForm({ ...form, passingPercent: e.target.value })} />
              </div>
            </div>
            <Button type="submit">Create &amp; Publish Quiz</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Published &amp; Draft Quizzes ({quizzes.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4">Title</th>
                  <th className="py-2 pr-4">Category</th>
                  <th className="py-2 pr-4">Mode</th>
                  <th className="py-2 pr-4">Questions</th>
                  <th className="py-2 pr-4">Attempts</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {quizzes.map((qz) => (
                  <tr key={qz.id}>
                    <td className="py-2.5 pr-4 font-medium">{qz.title}</td>
                    <td className="py-2.5 pr-4 text-xs">{qz.category?.name ?? "Mixed"}</td>
                    <td className="py-2.5 pr-4"><Badge>{formatLabel(qz.mode)}</Badge></td>
                    <td className="py-2.5 pr-4">{qz.questionCount}</td>
                    <td className="py-2.5 pr-4">{qz._count.attempts}</td>
                    <td className="py-2.5"><Badge variant="success">{formatLabel(qz.publicationStatus)}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
