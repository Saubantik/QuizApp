"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { CalendarDays, Download, CheckCircle2 } from "lucide-react";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, Label } from "@/components/ui/primitives";

interface StudyItem {
  id: string;
  title: string;
  scheduledFor: string;
  durationMin: number;
  itemType: string;
  isCompleted: boolean;
  notes: string | null;
}

export default function UserStudyPlannerPage() {
  const [items, setItems] = useState<StudyItem[]>([]);
  const [title, setTitle] = useState("");
  const [scheduledFor, setScheduledFor] = useState(() =>
    new Date(Date.now() + 86400000).toISOString().slice(0, 16)
  );
  const [durationMin, setDurationMin] = useState("30");

  async function load() {
    const res = await fetch("/api/user/study-planner");
    const json = await res.json();
    if (res.ok) setItems(json.data.items);
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/user/study-planner", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        scheduledFor: new Date(scheduledFor).toISOString(),
        durationMin: Number(durationMin),
      }),
    });
    if (res.ok) {
      toast.success("Study session scheduled.");
      setTitle("");
      void load();
    }
  }

  async function toggleDone(item: StudyItem) {
    await fetch("/api/user/study-planner", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, isCompleted: !item.isCompleted }),
    });
    void load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Personalized Study Planner</h1>
          <p className="text-sm text-muted-foreground">
            Schedule focused revision sessions and export them to your calendar (.ics).
          </p>
        </div>
        <a
          href="/api/user/study-planner?format=ics"
          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-card px-3.5 text-xs font-medium hover:bg-muted"
        >
          <Download className="h-3.5 w-3.5" /> Export Calendar (.ics)
        </a>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Schedule Study Session</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAdd} className="grid gap-4 sm:grid-cols-4">
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Topic / Goal</Label>
              <Input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Revise DBMS Normalization & Indexing"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Date &amp; Time</Label>
              <Input
                type="datetime-local"
                value={scheduledFor}
                onChange={(e) => setScheduledFor(e.target.value)}
              />
            </div>
            <div className="flex items-end gap-2">
              <Input
                type="number"
                min={10}
                max={240}
                value={durationMin}
                onChange={(e) => setDurationMin(e.target.value)}
                className="w-20"
              />
              <Button type="submit" className="flex-1">Add</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-2.5">
        {items.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center text-sm text-muted-foreground">
              No study sessions scheduled yet.
            </CardContent>
          </Card>
        ) : (
          items.map((item) => (
            <Card key={item.id}>
              <CardContent className="flex items-center justify-between gap-4 p-4">
                <div className="flex items-center gap-3">
                  <CalendarDays className="h-4 w-4 text-primary" />
                  <div>
                    <p className={item.isCompleted ? "text-sm line-through text-muted-foreground" : "text-sm font-medium"}>
                      {item.title}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {item.scheduledFor.slice(0, 16).replace("T", " ")} · {item.durationMin} min
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={item.isCompleted ? "success" : "secondary"}>
                    {item.isCompleted ? "Done" : "Planned"}
                  </Badge>
                  <Button size="sm" variant="outline" onClick={() => toggleDone(item)}>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {item.isCompleted ? "Undo" : "Complete"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
