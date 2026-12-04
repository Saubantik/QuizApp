"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { Send, Plus, Trash2, Bot, User as UserIcon } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button, Card, Input } from "@/components/ui/primitives";

interface ChatAction {
  label: string;
  href: string;
}

interface Message {
  id: string;
  role: string;
  content: string;
  actionsJson?: ChatAction[] | null;
  createdAt: string;
}

interface Conversation {
  id: string;
  title: string;
  updatedAt: string;
}

const QUICK_SUGGESTIONS = [
  "What is my latest score?",
  "What is my best score?",
  "Which topics should I improve?",
  "Show my upcoming examinations",
  "Recommend a quiz for me",
  "How is my leaderboard rank?",
];

export default function QuizAssistantPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  async function load(convId?: string | null) {
    const url = convId ? `/api/chat?conversationId=${convId}` : "/api/chat";
    const res = await fetch(url);
    const json = await res.json();
    if (res.ok) {
      setConversations(json.data.conversations);
      setActiveId(json.data.activeConversationId);
      setMessages(json.data.messages);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function sendMessage(text: string) {
    const clean = text.trim();
    if (!clean || sending) return;
    setInput("");
    setSending(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId: activeId, message: clean }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error?.message ?? "Failed to send message.");
        return;
      }
      setActiveId(json.data.conversationId);
      setMessages((prev) => [...prev, json.data.userMessage, json.data.assistantMessage]);
      void load(json.data.conversationId);
    } finally {
      setSending(false);
    }
  }

  async function deleteConv(id: string) {
    await fetch(`/api/chat?conversationId=${id}`, { method: "DELETE" });
    toast.success("Conversation deleted.");
    setActiveId(null);
    setMessages([]);
    void load(null);
  }

  return (
    <div className="mx-auto flex h-[calc(100vh-8rem)] max-w-6xl gap-4">
      {/* Conversation Sidebar */}
      <Card className="hidden w-64 shrink-0 flex-col p-3 md:flex">
        <Button
          size="sm"
          className="mb-3 w-full"
          onClick={() => {
            setActiveId(null);
            setMessages([]);
          }}
        >
          <Plus className="h-4 w-4" /> New Conversation
        </Button>
        <div className="flex-1 space-y-1 overflow-y-auto">
          {conversations.map((c) => (
            <div
              key={c.id}
              className={cn(
                "flex items-center justify-between gap-1 rounded-md px-2.5 py-2 text-xs",
                c.id === activeId ? "bg-primary/15 font-medium text-primary" : "hover:bg-muted"
              )}
            >
              <button
                type="button"
                className="flex-1 truncate text-left"
                onClick={() => void load(c.id)}
              >
                {c.title}
              </button>
              <button
                type="button"
                aria-label="Delete conversation"
                onClick={() => void deleteConv(c.id)}
                className="text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </Card>

      {/* Main Chat Panel */}
      <Card className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <div className="border-b border-border px-5 py-3">
          <h1 className="text-base font-bold">Quiz Assistant</h1>
          <p className="text-xs text-muted-foreground">
            Local intelligent assistant backed by your authorized QuizApp learning records.
          </p>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {messages.length === 0 ? (
            <div className="py-10 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Bot className="h-6 w-6" />
              </div>
              <p className="font-semibold">How can I help your learning today?</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Ask about your scores, weak topics, upcoming exams, or study tips.
              </p>
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={cn(
                  "flex gap-3",
                  m.role === "user" ? "justify-end" : "justify-start"
                )}
              >
                {m.role !== "user" ? (
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Bot className="h-4 w-4" />
                  </span>
                ) : null}
                <div
                  className={cn(
                    "max-w-[80%] rounded-lg px-4 py-2.5 text-sm whitespace-pre-wrap",
                    m.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "border border-border bg-muted/50 text-foreground"
                  )}
                >
                  {m.content}
                  {Array.isArray(m.actionsJson) && m.actionsJson.length > 0 ? (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {m.actionsJson.map((act) => (
                        <Link
                          key={act.href}
                          href={act.href}
                          className="inline-flex rounded-md border border-border bg-card px-2.5 py-1 text-xs font-medium text-primary hover:bg-muted"
                        >
                          {act.label} &rarr;
                        </Link>
                      ))}
                    </div>
                  ) : null}
                </div>
                {m.role === "user" ? (
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
                    <UserIcon className="h-4 w-4" />
                  </span>
                ) : null}
              </div>
            ))
          )}
          <div ref={bottomRef} />
        </div>

        {/* Quick Suggestions */}
        <div className="flex flex-wrap gap-1.5 border-t border-border bg-muted/30 px-4 py-2">
          {QUICK_SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => void sendMessage(s)}
              className="rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground hover:border-primary hover:text-foreground"
            >
              {s}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className="flex gap-2 border-t border-border p-3"
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Quiz Assistant about your scores, weak topics, or exams..."
            disabled={sending}
          />
          <Button type="submit" disabled={sending || !input.trim()}>
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </Card>
    </div>
  );
}
