"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Download } from "lucide-react";
import { formatDuration, formatLabel } from "@/lib/utils";
import { Badge, Card, CardContent, CardHeader, CardTitle, Input, Select } from "@/components/ui/primitives";

interface HistoryRow {
  id: string;
  title: string;
  mode: string;
  totalQuestions: number;
  correctCount: number;
  percentage: string;
  accuracy: string;
  passed: boolean;
  grade: string | null;
  timeSpentSec: number;
  submittedAt: string | null;
}

export default function UserHistoryPage() {
  const [attempts, setAttempts] = useState<HistoryRow[]>([]);
  const [search, setSearch] = useState("");
  const [modeFilter, setModeFilter] = useState("");

  useEffect(() => {
    fetch("/api/user/history")
      .then((r) => r.json())
      .then((j) => {
        if (j?.data?.attempts) setAttempts(j.data.attempts);
      });
  }, []);

  const filtered = attempts.filter((a) => {
    if (search && !a.title.toLowerCase().includes(search.toLowerCase())) return false;
    if (modeFilter && a.mode !== modeFilter) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Score History</h1>
          <p className="text-sm text-muted-foreground">
            Complete record of your completed quizzes and published examinations.
          </p>
        </div>
        <a
          href="/api/user/history?format=csv"
          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-card px-3.5 text-xs font-medium hover:bg-muted"
        >
          <Download className="h-3.5 w-3.5" /> Export CSV
        </a>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle>Completed Attempts ({filtered.length})</CardTitle>
          <div className="flex flex-wrap gap-2">
            <Input
              placeholder="Search title..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-52"
            />
            <Select
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value)}
              className="w-40"
            >
              <option value="">All Modes</option>
              {["CLASSIC", "PRACTICE", "EXAMINATION", "SPEED", "SURVIVAL", "ADAPTIVE", "DAILY_CHALLENGE", "REVIEW_MISTAKES"].map(
                (m) => (
                  <option key={m} value={m}>{formatLabel(m)}</option>
                )
              )}
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {filtered.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No matching score records yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-4">Assessment</th>
                    <th className="py-2 pr-4">Mode</th>
                    <th className="py-2 pr-4">Score</th>
                    <th className="py-2 pr-4">Correct</th>
                    <th className="py-2 pr-4">Time</th>
                    <th className="py-2 pr-4">Date</th>
                    <th className="py-2">Review</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.map((a) => (
                    <tr key={a.id}>
                      <td className="py-2.5 pr-4 font-medium">{a.title}</td>
                      <td className="py-2.5 pr-4"><Badge variant="outline">{formatLabel(a.mode)}</Badge></td>
                      <td className="py-2.5 pr-4">
                        <Badge variant={a.passed ? "success" : "destructive"}>
                          {Number(a.percentage).toFixed(1)}% ({a.grade ?? "—"})
                        </Badge>
                      </td>
                      <td className="py-2.5 pr-4 text-xs">
                        {a.correctCount}/{a.totalQuestions}
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-xs">
                        {formatDuration(a.timeSpentSec)}
                      </td>
                      <td className="py-2.5 pr-4 text-xs text-muted-foreground">
                        {a.submittedAt ? a.submittedAt.slice(0, 10) : "—"}
                      </td>
                      <td className="py-2.5">
                        <Link
                          href={`/user/results/${a.id}`}
                          className="text-xs font-medium text-primary hover:underline"
                        >
                          Details
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
