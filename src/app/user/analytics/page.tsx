"use client";

import { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
  BarChart,
  Bar,
} from "recharts";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, StatCard } from "@/components/ui/primitives";

interface AnalyticsData {
  totalCompleted: number;
  avgScore: number;
  progression: Array<{ index: number; label: string; title: string; score: number; accuracy: number }>;
  categoryBreakdown: Array<{
    category: string;
    accuracy: number;
    answered: number;
    correct: number;
    masteryLevel: string;
  }>;
}

export default function UserAnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);

  useEffect(() => {
    fetch("/api/user/analytics")
      .then((r) => r.json())
      .then((j) => {
        if (j?.data) setData(j.data);
      });
  }, []);

  if (!data) {
    return <div className="py-12 text-center text-sm text-muted-foreground">Loading analytics...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Performance Analytics</h1>
        <p className="text-sm text-muted-foreground">
          Real score progression, category mastery, and accuracy insights from your stored history.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Completed Assessments" value={data.totalCompleted} />
        <StatCard label="Average Score" value={`${data.avgScore}%`} />
        <StatCard label="Tracked Categories" value={data.categoryBreakdown.length} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Score Progression Over Time</CardTitle>
          <CardDescription>
            Each point represents a completed quiz or published examination. Dashed line shows your average ({data.avgScore}%).
          </CardDescription>
        </CardHeader>
        <CardContent className="h-72">
          {data.progression.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              Complete at least one quiz to visualize your score trend.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.progression}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 12 }} />
                <Tooltip />
                <ReferenceLine y={data.avgScore} stroke="#10b981" strokeDasharray="4 4" />
                <Line
                  type="monotone"
                  dataKey="score"
                  name="Score %"
                  stroke="hsl(var(--primary))"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Category Accuracy</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            {data.categoryBreakdown.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                No category data recorded yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.categoryBreakdown.slice(0, 8)}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="accuracy" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Topic Mastery Evidence</CardTitle>
            <CardDescription>Transparent mastery classification based on minimum sample thresholds.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {data.categoryBreakdown.length === 0 ? (
              <p className="text-sm text-muted-foreground">Answer questions to build topic mastery records.</p>
            ) : (
              data.categoryBreakdown.map((c) => (
                <div key={c.category} className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-sm">
                  <div>
                    <p className="font-medium">{c.category}</p>
                    <p className="text-xs text-muted-foreground">
                      {c.correct}/{c.answered} correct ({c.accuracy.toFixed(1)}%)
                    </p>
                  </div>
                  <Badge variant={c.accuracy >= 75 ? "success" : c.accuracy >= 55 ? "secondary" : "warning"}>
                    {c.masteryLevel}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
