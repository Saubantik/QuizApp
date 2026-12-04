"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { formatLabel } from "@/lib/utils";
import { Badge, Button, Card, CardContent } from "@/components/ui/primitives";

interface NotifRow {
  id: string;
  type: string;
  title: string;
  message: string;
  linkUrl: string | null;
  isRead: boolean;
  createdAt: string;
}

export default function UserNotificationsPage() {
  const [items, setItems] = useState<NotifRow[]>([]);

  async function load() {
    const res = await fetch("/api/user/notifications");
    const json = await res.json();
    if (res.ok) setItems(json.data.notifications);
  }

  useEffect(() => {
    void load();
  }, []);

  async function markAllRead() {
    await fetch("/api/user/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
    toast.success("All notifications marked as read.");
    void load();
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Notification Center</h1>
          <p className="text-sm text-muted-foreground">
            Updates for published exam results, assignments, achievements, and announcements.
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={markAllRead}>
          Mark All Read
        </Button>
      </div>

      {items.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            You&apos;re all caught up — no notifications yet.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {items.map((n) => (
            <Card key={n.id} className={n.isRead ? "opacity-75" : "border-primary/40"}>
              <CardContent className="flex items-start justify-between gap-4 p-4">
                <div className="space-y-1 text-sm">
                  <div className="flex items-center gap-2">
                    <Badge variant={n.isRead ? "secondary" : "default"}>{formatLabel(n.type)}</Badge>
                    <span className="font-semibold">{n.title}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">{n.message}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {n.createdAt.slice(0, 19).replace("T", " ")} UTC
                  </p>
                </div>
                {n.linkUrl ? (
                  <Link href={n.linkUrl} className="shrink-0 text-xs font-medium text-primary hover:underline">
                    Open &rarr;
                  </Link>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
