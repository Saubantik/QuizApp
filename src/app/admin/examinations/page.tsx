"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { formatLabel } from "@/lib/utils";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Label, Textarea } from "@/components/ui/primitives";

interface ExamRow {
  id: string;
  code: string;
  title: string;
  subject: string;
  status: string;
  scheduledStart: string;
  scheduledEnd: string;
  durationSec: number;
  totalMarks: string;
  passingMarks: string;
  _count: { questions: number; attempts: number };
}

interface QuestionItem {
  id: string;
  code: string;
  questionText: string;
  questionType: string;
}

export default function AdminExaminationsPage() {
  const [exams, setExams] = useState<ExamRow[]>([]);
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [form, setForm] = useState({
    title: "",
    subject: "Computer Science",
    instructions: "Answer all questions within the allotted duration.",
    durationMin: "30",
    passingMarks: "5",
  });

  async function load() {
    const [eRes, qRes] = await Promise.all([
      fetch("/api/admin/examinations"),
      fetch("/api/admin/questions?pageSize=40"),
    ]);
    const [ej, qj] = await Promise.all([eRes.json(), qRes.json()]);
    if (eRes.ok) setExams(ej.data.examinations);
    if (qRes.ok) setQuestions(qj.data.questions);
  }

  useEffect(() => {
    void load();
  }, []);

  function toggleQuestion(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (selectedIds.length === 0) {
      toast.error("Select at least one question for the examination.");
      return;
    }
    const now = new Date();
    const end = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const res = await fetch("/api/admin/examinations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: form.title,
        subject: form.subject,
        instructions: form.instructions,
        scheduledStart: now.toISOString(),
        scheduledEnd: end.toISOString(),
        durationSec: Number(form.durationMin) * 60,
        passingMarks: Number(form.passingMarks),
        assignToAll: true,
        questionIds: selectedIds,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json?.error?.message ?? "Failed to create examination.");
      return;
    }
    toast.success(`Examination ${json.data.examination.code} created.`);
    setForm((f) => ({ ...f, title: "" }));
    setSelectedIds([]);
    void load();
  }

  async function publishResults(examId: string) {
    const res = await fetch(`/api/admin/examinations/${examId}/publish`, {
      method: "POST",
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json?.error?.message ?? "Unable to publish results.");
      return;
    }
    toast.success(`Published results for ${json.data.publishedAttempts} attempt(s).`);
    void load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Examination Management</h1>
        <p className="text-sm text-muted-foreground">
          Create formal timed examinations, assign questions, monitor submissions, and publish results.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Create &amp; Schedule Examination</CardTitle>
          <CardDescription>
            Select questions below (including descriptive questions for manual grading).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Examination Title</Label>
                <Input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. Semester Final Assessment"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Subject</Label>
                <Input
                  required
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <Label>Duration (min)</Label>
                  <Input
                    type="number"
                    min={5}
                    value={form.durationMin}
                    onChange={(e) => setForm({ ...form, durationMin: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Pass Marks</Label>
                  <Input
                    type="number"
                    min={0}
                    value={form.passingMarks}
                    onChange={(e) => setForm({ ...form, passingMarks: e.target.value })}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Instructions</Label>
              <Textarea
                rows={2}
                value={form.instructions}
                onChange={(e) => setForm({ ...form, instructions: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label>Select Questions ({selectedIds.length} selected)</Label>
              <div className="max-h-52 space-y-1.5 overflow-y-auto rounded-md border border-border p-3">
                {questions.map((q) => (
                  <label
                    key={q.id}
                    className="flex cursor-pointer items-start gap-2 rounded p-1.5 text-xs hover:bg-muted"
                  >
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(q.id)}
                      onChange={() => toggleQuestion(q.id)}
                      className="mt-0.5"
                    />
                    <span className="font-mono text-muted-foreground">{q.code}</span>
                    <span className="flex-1">{q.questionText}</span>
                    <Badge variant="outline">{formatLabel(q.questionType)}</Badge>
                  </label>
                ))}
              </div>
            </div>

            <Button type="submit">Create Active Examination</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Examinations ({exams.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4">Code / Title</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Questions</th>
                  <th className="py-2 pr-4">Submissions</th>
                  <th className="py-2">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {exams.map((ex) => (
                  <tr key={ex.id}>
                    <td className="py-2.5 pr-4">
                      <p className="font-medium">{ex.title}</p>
                      <p className="font-mono text-xs text-muted-foreground">
                        {ex.code} · {ex.subject} · {Math.round(ex.durationSec / 60)} min
                      </p>
                    </td>
                    <td className="py-2.5 pr-4">
                      <Badge variant={ex.status === "RESULTS_PUBLISHED" ? "success" : "default"}>
                        {formatLabel(ex.status)}
                      </Badge>
                    </td>
                    <td className="py-2.5 pr-4">{ex._count.questions}</td>
                    <td className="py-2.5 pr-4">{ex._count.attempts}</td>
                    <td className="py-2.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => publishResults(ex.id)}
                      >
                        Publish Results
                      </Button>
                    </td>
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
