"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input } from "@/components/ui/primitives";

interface ClassroomItem {
  id: string;
  name: string;
  subject: string;
  description: string | null;
  joinCode: string;
  announcements: Array<{ id: string; title: string; content: string; createdAt: string }>;
  _count: { members: number; assignments: number; examinations: number };
}

export default function UserClassroomsPage() {
  const [classrooms, setClassrooms] = useState<ClassroomItem[]>([]);
  const [joinCode, setJoinCode] = useState("");
  const [joining, setJoining] = useState(false);

  async function load() {
    const res = await fetch("/api/user/classrooms");
    const json = await res.json();
    if (res.ok) setClassrooms(json.data.classrooms);
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    setJoining(true);
    try {
      const res = await fetch("/api/user/classrooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ joinCode }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error?.message ?? "Unable to join classroom.");
        return;
      }
      toast.success(`Joined "${json.data.classroomName}"!`);
      setJoinCode("");
      void load();
    } finally {
      setJoining(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Classrooms</h1>
          <p className="text-sm text-muted-foreground">
            Join classrooms with an administrator-issued code to access announcements and assignments.
          </p>
        </div>
        <form onSubmit={handleJoin} className="flex gap-2">
          <Input
            placeholder="Enter join code (e.g. CS-DEMO-2026)"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value)}
            required
            className="w-60"
          />
          <Button type="submit" disabled={joining}>
            {joining ? "Joining..." : "Join"}
          </Button>
        </form>
      </div>

      {classrooms.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            You have not joined any classrooms yet. Enter a classroom join code above to enroll.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {classrooms.map((c) => (
            <Card key={c.id}>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle>{c.name}</CardTitle>
                  <Badge variant="outline">{c.subject}</Badge>
                </div>
                <CardDescription>{c.description ?? "Active classroom"}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex gap-4 text-xs text-muted-foreground">
                  <span>{c._count.members} members</span>
                  <span>{c._count.assignments} assignments</span>
                  <span>{c._count.examinations} exams</span>
                </div>
                {c.announcements.length > 0 ? (
                  <div className="space-y-2 border-t border-border pt-3">
                    <p className="text-xs font-semibold uppercase text-muted-foreground">
                      Recent Announcements
                    </p>
                    {c.announcements.map((a) => (
                      <div key={a.id} className="rounded-md bg-muted/50 p-2.5 text-xs">
                        <p className="font-medium text-foreground">{a.title}</p>
                        <p className="mt-0.5 text-muted-foreground">{a.content}</p>
                      </div>
                    ))}
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
