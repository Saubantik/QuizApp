"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { formatLabel } from "@/lib/utils";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, Label, Select, Textarea } from "@/components/ui/primitives";

interface AnnouncementRow {
  id: string;
  title: string;
  content: string;
  priority: string;
  createdAt: string;
}

export default function AdminAnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<AnnouncementRow[]>([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [priority, setPriority] = useState("NORMAL");

  async function load() {
    const res = await fetch("/api/admin/announcements");
    const json = await res.json();
    if (res.ok) setAnnouncements(json.data.announcements);
  }

  useEffect(() => {
    void load();
  }, []);

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/announcements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, content, priority }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json?.error?.message ?? "Failed to publish announcement.");
      return;
    }
    toast.success("Announcement published to all active learners.");
    setTitle("");
    setContent("");
    void load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Platform Announcements</h1>
        <p className="text-sm text-muted-foreground">
          Publish platform-wide notices directly into learners&apos; notification centers.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Publish Announcement</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePublish} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Title</Label>
                <Input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Midterm Examination Window Open" />
              </div>
              <div className="space-y-1.5">
                <Label>Priority</Label>
                <Select value={priority} onChange={(e) => setPriority(e.target.value)}>
                  <option value="NORMAL">Normal</option>
                  <option value="HIGH">High</option>
                  <option value="URGENT">Urgent</option>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Message</Label>
              <Textarea required value={content} onChange={(e) => setContent(e.target.value)} />
            </div>
            <Button type="submit">Publish Announcement</Button>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-3">
        {announcements.map((a) => (
          <Card key={a.id}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-base">{a.title}</CardTitle>
              <Badge variant={a.priority === "URGENT" ? "destructive" : "secondary"}>{formatLabel(a.priority)}</Badge>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              <p>{a.content}</p>
              <p className="mt-2 text-xs">{a.createdAt.slice(0, 19).replace("T", " ")} UTC</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
