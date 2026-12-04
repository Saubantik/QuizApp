"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Play, Clock, HelpCircle, Bookmark } from "lucide-react";
import { formatLabel } from "@/lib/utils";
import { Badge, Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Input } from "@/components/ui/primitives";

interface QuizItem {
  id: string;
  title: string;
  description: string | null;
  mode: string;
  difficulty: string | null;
  isOfficial?: boolean;
  isCommunity?: boolean;
  questionCount: number;
  timeLimitSec: number;
  category: { name: string } | null;
  _count: { attempts: number };
}

export default function UserQuizzesPage() {
  const router = useRouter();
  const [quizzes, setQuizzes] = useState<QuizItem[]>([]);
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [search, setSearch] = useState("");
  const [startingId, setStartingId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/quizzes")
      .then((r) => r.json())
      .then((j) => {
        if (j?.data?.quizzes) setQuizzes(j.data.quizzes);
      });
    fetch("/api/user/bookmarks")
      .then((r) => r.json())
      .then((j) => {
        if (j?.data?.quizIds) setBookmarks(j.data.quizIds);
      });
  }, []);

  async function toggleBookmark(quizId: string) {
    const res = await fetch("/api/user/bookmarks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quizId }),
    });
    const json = await res.json();
    if (res.ok) {
      setBookmarks((prev) =>
        json.data.bookmarked ? [...prev, quizId] : prev.filter((id) => id !== quizId)
      );
      toast.success(json.data.bookmarked ? "Quiz bookmarked." : "Bookmark removed.");
    }
  }

  async function startQuiz(quizId: string) {
    setStartingId(quizId);
    try {
      const res = await fetch("/api/attempts/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quizId }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error?.message ?? "Unable to start quiz.");
        return;
      }
      router.push(`/user/play/${json.data.attemptId}`);
    } finally {
      setStartingId(null);
    }
  }

  const filtered = quizzes.filter((q) => {
    if (onlyBookmarked && !bookmarks.includes(q.id)) return false;
    return (
      q.title.toLowerCase().includes(search.toLowerCase()) ||
      (q.category?.name ?? "").toLowerCase().includes(search.toLowerCase())
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Explore Quizzes</h1>
          <p className="text-sm text-muted-foreground">
            Attempt official quizzes curated from QuizApp&apos;s independent question bank.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant={onlyBookmarked ? "default" : "outline"}
            onClick={() => setOnlyBookmarked((v) => !v)}
          >
            <Bookmark className="h-3.5 w-3.5" />
            Bookmarked ({bookmarks.length})
          </Button>
          <Input
            placeholder="Search quizzes or categories..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-60"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((qz) => {
          const isSaved = bookmarks.includes(qz.id);
          return (
          <Card key={qz.id} className="flex flex-col justify-between">
            <CardHeader>
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant={qz.isCommunity ? "secondary" : "default"}>
                    {qz.isCommunity ? "Community" : "Official"}
                  </Badge>
                  <Badge variant="outline">{formatLabel(qz.mode)}</Badge>
                  {qz.difficulty ? <Badge variant="outline">{formatLabel(qz.difficulty)}</Badge> : null}
                </div>
                <button
                  type="button"
                  aria-label={isSaved ? "Remove bookmark" : "Bookmark quiz"}
                  onClick={() => void toggleBookmark(qz.id)}
                  className={isSaved ? "text-primary" : "text-muted-foreground hover:text-foreground"}
                >
                  <Bookmark className="h-4 w-4" fill={isSaved ? "currentColor" : "none"} />
                </button>
              </div>
              <CardTitle>{qz.title}</CardTitle>
              <CardDescription>{qz.description ?? "Official QuizApp assessment."}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <HelpCircle className="h-3.5 w-3.5" /> {qz.questionCount} questions
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />{" "}
                {qz.timeLimitSec > 0 ? `${Math.round(qz.timeLimitSec / 60)} min` : "Untimed"}
              </span>
              <span>{qz.category?.name ?? "Mixed"}</span>
            </CardContent>
            <CardFooter>
              <Button
                className="w-full"
                onClick={() => startQuiz(qz.id)}
                disabled={startingId === qz.id}
              >
                <Play className="h-4 w-4" />
                {startingId === qz.id ? "Preparing Quiz..." : "Start Quiz"}
              </Button>
            </CardFooter>
          </Card>
          );
        })}
      </div>
    </div>
  );
}
