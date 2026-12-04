"use client";

import { useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";
import { toast } from "sonner";
import { Users, Play, Radio } from "lucide-react";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input } from "@/components/ui/primitives";

interface Player {
  userId: string;
  username: string;
  fullName: string;
  ready: boolean;
  score: number;
}

interface RoomState {
  code: string;
  hostUserId: string;
  status: "LOBBY" | "ACTIVE" | "FINISHED";
  currentIndex: number;
  totalQuestions: number;
  players: Player[];
}

interface ActiveQuestion {
  index: number;
  total: number;
  questionText: string;
  options: Array<{ id: string; text: string }>;
  deadline: number;
}

const REALTIME_URL = process.env.NEXT_PUBLIC_REALTIME_URL ?? "http://localhost:4001";

export default function UserMultiplayerPage() {
  const socketRef = useRef<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  const [room, setRoom] = useState<RoomState | null>(null);
  const [question, setQuestion] = useState<ActiveQuestion | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [revealedAnswer, setRevealedAnswer] = useState<string | null>(null);

  useEffect(() => {
    const socket = io(REALTIME_URL, {
      withCredentials: true,
      reconnectionAttempts: 5,
    });
    socketRef.current = socket;

    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));
    socket.on("room:state", (state: RoomState) => setRoom(state));
    socket.on("room:question", (q: ActiveQuestion) => {
      setQuestion(q);
      setSelected(null);
      setRevealedAnswer(null);
    });
    socket.on("room:reveal", (data: { correctAnswer: string }) => {
      setRevealedAnswer(data.correctAnswer);
    });
    socket.on("room:finished", () => {
      toast.success("Multiplayer match finished!");
      setQuestion(null);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  function createRoom() {
    socketRef.current?.emit("room:create", { questionCount: 5 }, (res: { ok: boolean; error?: string }) => {
      if (!res?.ok) toast.error(res?.error ?? "Unable to create room.");
    });
  }

  function joinRoom(e: React.FormEvent) {
    e.preventDefault();
    socketRef.current?.emit("room:join", { code: joinCode }, (res: { ok: boolean; error?: string }) => {
      if (!res?.ok) toast.error(res?.error ?? "Unable to join room.");
    });
  }

  function startRoom() {
    if (!room) return;
    socketRef.current?.emit("room:start", { code: room.code }, (res: { ok: boolean; error?: string }) => {
      if (!res?.ok) toast.error(res?.error ?? "Unable to start match.");
    });
  }

  function submitAnswer(optId: string) {
    if (!room || selected) return;
    setSelected(optId);
    socketRef.current?.emit("room:answer", { code: room.code, answer: optId });
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Real-Time Multiplayer</h1>
          <p className="text-sm text-muted-foreground">
            Create or join an authenticated live quiz room powered by Socket.IO.
          </p>
        </div>
        <Badge variant={connected ? "success" : "warning"}>
          <Radio className="mr-1 h-3 w-3" />
          {connected ? "Realtime Connected" : "Realtime Offline (Run npm run realtime:dev)"}
        </Badge>
      </div>

      {!room ? (
        <div className="grid gap-5 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Create a Room</CardTitle>
              <CardDescription>
                Generate a 6-character room code and invite learners to compete live.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={createRoom} disabled={!connected} className="w-full">
                <Users className="h-4 w-4" /> Create 5-Question Room
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Join Room by Code</CardTitle>
              <CardDescription>Enter the room code shared by the host.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={joinRoom} className="flex gap-2">
                <Input
                  placeholder="ROOM CODE"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  required
                />
                <Button type="submit" disabled={!connected}>Join</Button>
              </form>
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="space-y-5">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Room {room.code}</CardTitle>
                <CardDescription>
                  Status: {room.status} · {room.players.length} player(s)
                </CardDescription>
              </div>
              {room.status === "LOBBY" ? (
                <Button onClick={startRoom}>
                  <Play className="h-4 w-4" /> Start Match (Host)
                </Button>
              ) : null}
            </CardHeader>
            <CardContent className="space-y-2">
              {room.players.map((p, idx) => (
                <div
                  key={p.userId}
                  className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-sm"
                >
                  <span>
                    #{idx + 1} {p.fullName}{" "}
                    <span className="text-xs text-muted-foreground">@{p.username}</span>
                  </span>
                  <Badge variant="secondary">{p.score} pts</Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          {question ? (
            <Card>
              <CardHeader>
                <CardDescription>
                  Question {question.index + 1} of {question.total}
                </CardDescription>
                <CardTitle>{question.questionText}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {question.options.map((opt) => (
                  <Button
                    key={opt.id}
                    variant={
                      revealedAnswer === opt.id
                        ? "success"
                        : selected === opt.id
                          ? "default"
                          : "outline"
                    }
                    className="w-full justify-start"
                    disabled={Boolean(selected)}
                    onClick={() => submitAnswer(opt.id)}
                  >
                    <span className="mr-2 font-mono">{opt.id}.</span> {opt.text}
                  </Button>
                ))}
                {revealedAnswer ? (
                  <p className="text-xs font-medium text-success">
                    Correct Answer: {revealedAnswer} — next question starting shortly...
                  </p>
                ) : null}
              </CardContent>
            </Card>
          ) : null}
        </div>
      )}
    </div>
  );
}
