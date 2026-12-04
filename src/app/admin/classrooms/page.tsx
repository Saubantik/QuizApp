"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, Label } from "@/components/ui/primitives";

interface ClassroomRow {
  id: string;
  name: string;
  subject: string;
  description: string | null;
  joinCode: string;
  _count: { members: number; assignments: number; examinations: number };
}

export default function AdminClassroomsPage() {
  const [classrooms, setClassrooms] = useState<ClassroomRow[]>([]);
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");

  async function load() {
    const res = await fetch("/api/admin/classrooms");
    const json = await res.json();
    if (res.ok) setClassrooms(json.data.classrooms);
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/classrooms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, subject, description }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json?.error?.message ?? "Failed to create classroom.");
      return;
    }
    toast.success(`Classroom created (Join code: ${json.data.classroom.joinCode})`);
    setName("");
    setSubject("");
    setDescription("");
    void load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Classroom Management</h1>
        <p className="text-sm text-muted-foreground">
          Create classrooms, distribute joining codes, and track group assessments.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Create Classroom</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-4">
            <div className="space-y-1.5">
              <Label>Classroom Name</Label>
              <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="CS Batch 2026" />
            </div>
            <div className="space-y-1.5">
              <Label>Subject</Label>
              <Input required value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Computer Science" />
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional notes" />
            </div>
            <div className="flex items-end">
              <Button type="submit" className="w-full">Create Classroom</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {classrooms.map((c) => (
          <Card key={c.id}>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle>{c.name}</CardTitle>
                <Badge className="font-mono">{c.joinCode}</Badge>
              </div>
              <p className="text-xs text-muted-foreground">{c.subject}</p>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              <p>{c.description ?? "No description provided."}</p>
              <div className="mt-3 flex gap-3 font-medium text-foreground">
                <span>{c._count.members} students</span>
                <span>{c._count.assignments} assignments</span>
                <span>{c._count.examinations} exams</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
