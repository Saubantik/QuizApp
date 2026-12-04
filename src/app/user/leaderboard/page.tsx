"use client";

import { useEffect, useState } from "react";
import { Trophy } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/primitives";

interface LeaderRow {
  rank: number;
  id: string;
  username: string;
  fullName: string;
  level: number;
  xp: number;
  rankingPoints: number;
  currentStreak: number;
  completedQuizzes: number;
  isCurrentUser: boolean;
}

export default function UserLeaderboardPage() {
  const [rows, setRows] = useState<LeaderRow[]>([]);

  useEffect(() => {
    fetch("/api/leaderboards")
      .then((r) => r.json())
      .then((j) => {
        if (j?.data?.leaderboard) setRows(j.data.leaderboard);
      });
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Global Leaderboard</h1>
        <p className="text-sm text-muted-foreground">
          Competitive rankings based on eligible ranked assessments. Practice modes award XP without inflating competitive ranking points.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-warning" /> Top Learners
          </CardTitle>
          <CardDescription>Deterministic tie-breaking: Ranking Points &rarr; Total XP &rarr; Join Date.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4">Rank</th>
                  <th className="py-2 pr-4">Learner</th>
                  <th className="py-2 pr-4">Ranking Points</th>
                  <th className="py-2 pr-4">Level / XP</th>
                  <th className="py-2">Completed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((r) => (
                  <tr
                    key={r.id}
                    className={cn(r.isCurrentUser && "bg-primary/10 font-medium")}
                  >
                    <td className="py-2.5 pr-4 font-mono font-bold">#{r.rank}</td>
                    <td className="py-2.5 pr-4">
                      {r.fullName}{" "}
                      <span className="text-xs text-muted-foreground">@{r.username}</span>
                      {r.isCurrentUser ? <Badge className="ml-2">You</Badge> : null}
                    </td>
                    <td className="py-2.5 pr-4 font-mono font-semibold">{r.rankingPoints}</td>
                    <td className="py-2.5 pr-4 text-xs">
                      Lvl {r.level} · {r.xp} XP
                    </td>
                    <td className="py-2.5 text-xs">{r.completedQuizzes}</td>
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
