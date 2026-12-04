"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Target, CheckCircle2 } from "lucide-react";
import { formatLabel } from "@/lib/utils";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Select } from "@/components/ui/primitives";

interface GoalRow {
  id: string;
  title: string;
  goalType: string;
  targetValue: number;
  period: string;
  isActive: boolean;
  completedAt: string | null;
}

export function LearningGoalsPanel() {
  const [goals, setGoals] = useState<GoalRow[]>([]);
  const [title, setTitle] = useState("");
  const [period, setPeriod] = useState("WEEKLY");
  const [targetValue, setTargetValue] = useState("5");

  async function load() {
    const res = await fetch("/api/user/goals");
    const json = await res.json();
    if (res.ok) setGoals(json.data.goals);
  }

  useEffect(() => {
    void load();
  }, []);

  async function addGoal(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/user/goals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, period, targetValue: Number(targetValue) }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json?.error?.message ?? "Could not add learning goal.");
      return;
    }
    toast.success("Learning goal saved.");
    setTitle("");
    void load();
  }

  async function toggleGoal(g: GoalRow) {
    await fetch("/api/user/goals", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: g.id, completed: g.isActive }),
    });
    toast.success(g.isActive ? "Goal marked completed!" : "Goal reopened.");
    void load();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Target className="h-4 w-4 text-primary" /> Personal Learning Goals
        </CardTitle>
        <CardDescription>
          Set daily or weekly targets for quizzes, questions, or accuracy and track completion.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={addGoal} className="grid gap-2 sm:grid-cols-4">
          <Input
            placeholder="e.g. Complete 5 CS quizzes"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="sm:col-span-2"
          />
          <Select value={period} onChange={(e) => setPeriod(e.target.value)}>
            <option value="DAILY">Daily</option>
            <option value="WEEKLY">Weekly</option>
            <option value="MONTHLY">Monthly</option>
          </Select>
          <div className="flex gap-2">
            <Input
              type="number"
              min={1}
              max={500}
              value={targetValue}
              onChange={(e) => setTargetValue(e.target.value)}
              className="w-20"
            />
            <Button type="submit" className="flex-1">Add</Button>
          </div>
        </form>

        {goals.length === 0 ? (
          <p className="text-xs text-muted-foreground">No learning goals set yet.</p>
        ) : (
          <div className="space-y-2">
            {goals.map((g) => (
              <div
                key={g.id}
                className="flex items-center justify-between gap-3 rounded-md border border-border px-3 py-2 text-sm"
              >
                <div>
                  <p className={!g.isActive ? "line-through text-muted-foreground" : "font-medium"}>
                    {g.title}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatLabel(g.period)} target: {g.targetValue}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={!g.isActive ? "success" : "secondary"}>
                    {!g.isActive ? "Completed" : "Active"}
                  </Badge>
                  <Button size="sm" variant="outline" onClick={() => void toggleGoal(g)}>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {g.isActive ? "Complete" : "Reopen"}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
