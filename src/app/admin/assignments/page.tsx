"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, Label, Select } from "@/components/ui/primitives";

interface AssignmentRow {
  id: string;
  title: string;
  dueAt: string;
  maxMarks: string;
  classroom: { name: string };
  quiz: { title: string } | null;
  _count: { submissions: number };
}

export default function AdminAssignmentsPage() {
  const [assignments, setAssignments] = useState<AssignmentRow[]>([]);
  const [classrooms, setClassrooms] = useState<Array<{ id: string; name: string }>>([]);
  const [quizzes, setQuizzes] = useState<Array<{ id: string; title: string }>>([]);
  const [form, setForm] = useState({
    title: "",
    classroomId: "",
    quizId: "",
    dueDays: "7",
    maxMarks: "100",
  });

  async function load() {
    const [aRes, cRes, qRes] = await Promise.all([
      fetch("/api/admin/assignments"),
      fetch("/api/admin/classrooms"),
      fetch("/api/admin/quizzes"),
    ]);
    const [aj, cj, qj] = await Promise.all([aRes.json(), cRes.json(), qRes.json()]);
    if (aRes.ok) setAssignments(aj.data.assignments);
    if (cRes.ok) {
      setClassrooms(cj.data.classrooms);
      if (cj.data.classrooms[0]) {
        setForm((f) => ({ ...f, classroomId: f.classroomId || cj.data.classrooms[0].id }));
      }
    }
    if (qRes.ok) setQuizzes(qj.data.quizzes);
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const dueAt = new Date(Date.now() + Number(form.dueDays) * 86400000).toISOString();
    const res = await fetch("/api/admin/assignments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: form.title,
        classroomId: form.classroomId,
        quizId: form.quizId || null,
        dueAt,
        maxMarks: Number(form.maxMarks),
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json?.error?.message ?? "Failed to create assignment.");
      return;
    }
    toast.success("Assignment published and classroom members notified.");
    setForm((f) => ({ ...f, title: "" }));
    void load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Assignment Management</h1>
        <p className="text-sm text-muted-foreground">
          Publish classroom assignments linked to official quizzes with due dates.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Create Assignment</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-4">
            <div className="space-y-1.5">
              <Label>Title</Label>
              <Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Week 3 Quiz Assignment" />
            </div>
            <div className="space-y-1.5">
              <Label>Classroom</Label>
              <Select value={form.classroomId} onChange={(e) => setForm({ ...form, classroomId: e.target.value })}>
                {classrooms.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Linked Quiz (optional)</Label>
              <Select value={form.quizId} onChange={(e) => setForm({ ...form, quizId: e.target.value })}>
                <option value="">None</option>
                {quizzes.map((q) => (
                  <option key={q.id} value={q.id}>{q.title}</option>
                ))}
              </Select>
            </div>
            <div className="flex items-end">
              <Button type="submit" className="w-full" disabled={!form.classroomId}>
                Publish Assignment
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Assignments ({assignments.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4">Title</th>
                  <th className="py-2 pr-4">Classroom</th>
                  <th className="py-2 pr-4">Linked Quiz</th>
                  <th className="py-2 pr-4">Due Date</th>
                  <th className="py-2">Submissions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {assignments.map((a) => (
                  <tr key={a.id}>
                    <td className="py-2.5 pr-4 font-medium">{a.title}</td>
                    <td className="py-2.5 pr-4 text-xs">{a.classroom.name}</td>
                    <td className="py-2.5 pr-4 text-xs">{a.quiz?.title ?? "—"}</td>
                    <td className="py-2.5 pr-4 text-xs">{a.dueAt.slice(0, 10)}</td>
                    <td className="py-2.5"><Badge variant="secondary">{a._count.submissions}</Badge></td>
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
