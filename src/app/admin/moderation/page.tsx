"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { formatLabel } from "@/lib/utils";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from "@/components/ui/primitives";

interface ReportRow {
  id: string;
  reason: string;
  details: string | null;
  status: string;
  createdAt: string;
  question: { code: string; questionText: string };
  reporter: { username: string };
}

interface CommunityQuizRow {
  id: string;
  title: string;
  moderationStatus: string;
  publicationStatus: string;
  creator: { username: string } | null;
  category: { name: string } | null;
}

export default function AdminModerationPage() {
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [communityQuizzes, setCommunityQuizzes] = useState<CommunityQuizRow[]>([]);

  async function load() {
    const res = await fetch("/api/admin/moderation");
    const json = await res.json();
    if (res.ok) {
      setReports(json.data.reports);
      setCommunityQuizzes(json.data.communityQuizzes ?? []);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function resolveReport(id: string, status: string) {
    const res = await fetch("/api/admin/moderation", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      toast.success(`Report marked as ${formatLabel(status).toLowerCase()}.`);
      void load();
    }
  }

  async function moderateCommunityQuiz(id: string, status: string) {
    const res = await fetch("/api/admin/moderation", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status, targetType: "COMMUNITY_QUIZ" }),
    });
    if (res.ok) {
      toast.success(`Community quiz ${formatLabel(status).toLowerCase()}.`);
      void load();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Moderation &amp; Content Reports</h1>
        <p className="text-sm text-muted-foreground">
          Review reported questions and resolve quality or accuracy flags.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Reported Questions ({reports.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {reports.length === 0 ? (
            <p className="text-sm text-muted-foreground">No content reports awaiting moderation.</p>
          ) : (
            <div className="space-y-3">
              {reports.map((r) => (
                <div key={r.id} className="rounded-lg border border-border p-4 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs">{r.question.code}</span>
                    <Badge>{formatLabel(r.status)}</Badge>
                  </div>
                  <p className="mt-1 font-medium">{r.question.questionText}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Reported by @{r.reporter.username}: {r.reason} {r.details ? `— ${r.details}` : ""}
                  </p>
                  <div className="mt-3 flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => resolveReport(r.id, "RESOLVED")}>
                      Mark Resolved
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => resolveReport(r.id, "REJECTED")}>
                      Dismiss
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Community Quiz Submissions ({communityQuizzes.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {communityQuizzes.length === 0 ? (
            <p className="text-sm text-muted-foreground">No community quizzes submitted yet.</p>
          ) : (
            <div className="space-y-3">
              {communityQuizzes.map((qz) => (
                <div key={qz.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-4 text-sm">
                  <div>
                    <p className="font-medium">{qz.title}</p>
                    <p className="text-xs text-muted-foreground">
                      By @{qz.creator?.username ?? "user"} · {qz.category?.name ?? "Mixed"} · {formatLabel(qz.publicationStatus)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge>{formatLabel(qz.moderationStatus)}</Badge>
                    <Button size="sm" variant="outline" onClick={() => moderateCommunityQuiz(qz.id, "APPROVED")}>
                      Approve &amp; Publish
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => moderateCommunityQuiz(qz.id, "REJECTED")}>
                      Reject
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
