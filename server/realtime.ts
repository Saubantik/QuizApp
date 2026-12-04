import http from "http";
import crypto from "crypto";
import { Server, Socket } from "socket.io";
import { PrismaClient, AccountStatus, PublicationStatus, QuestionType } from "@prisma/client";
import { secureShuffle } from "../src/lib/quiz-engine/selection";

const prisma = new PrismaClient();
const PORT = Number(process.env.REALTIME_PORT ?? 4001);
const APP_ORIGIN = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

interface AuthSocketData {
  userId: string;
  username: string;
  fullName: string;
}

interface RoomPlayer {
  userId: string;
  username: string;
  fullName: string;
  ready: boolean;
  score: number;
  answeredCurrent: boolean;
}

interface RoomQuestion {
  id: string;
  questionText: string;
  options: Array<{ id: string; text: string }>;
  correctAnswer: string;
}

interface RoomState {
  code: string;
  hostUserId: string;
  status: "LOBBY" | "ACTIVE" | "FINISHED";
  players: Map<string, RoomPlayer>;
  questions: RoomQuestion[];
  currentIndex: number;
  questionDeadline: number | null;
  timer?: NodeJS.Timeout;
}

const rooms = new Map<string, RoomState>();

function parseCookie(cookieHeader: string | undefined, name: string): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const [k, ...rest] = part.trim().split("=");
    if (k === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

function generateRoomCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 6; i++) {
    out += chars[crypto.randomInt(0, chars.length)];
  }
  return out;
}

function serializeRoom(room: RoomState) {
  return {
    code: room.code,
    hostUserId: room.hostUserId,
    status: room.status,
    currentIndex: room.currentIndex,
    totalQuestions: room.questions.length,
    questionDeadline: room.questionDeadline,
    players: Array.from(room.players.values())
      .map((p) => ({
        userId: p.userId,
        username: p.username,
        fullName: p.fullName,
        ready: p.ready,
        score: p.score,
      }))
      .sort((a, b) => b.score - a.score),
  };
}

const httpServer = http.createServer((req, res) => {
  if (req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true, service: "quizapp-realtime", rooms: rooms.size }));
    return;
  }
  res.writeHead(404);
  res.end();
});

const io = new Server(httpServer, {
  cors: {
    origin: APP_ORIGIN,
    credentials: true,
  },
});

// Authenticate every WebSocket connection against PostgreSQL Session table
io.use(async (socket, next) => {
  try {
    const rawToken = parseCookie(socket.handshake.headers.cookie, "quizapp_session");
    if (!rawToken) return next(new Error("Authentication required."));

    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
    const session = await prisma.session.findUnique({
      where: { tokenHash },
      include: {
        user: {
          select: { id: true, username: true, fullName: true, status: true },
        },
      },
    });

    if (!session || session.revokedAt || session.expiresAt <= new Date()) {
      return next(new Error("Session expired or revoked."));
    }
    if (session.user.status !== AccountStatus.ACTIVE) {
      return next(new Error("Account is inactive."));
    }

    (socket.data as AuthSocketData) = {
      userId: session.user.id,
      username: session.user.username,
      fullName: session.user.fullName,
    };
    return next();
  } catch {
    return next(new Error("Authentication verification failed."));
  }
});

function broadcastQuestion(room: RoomState) {
  if (room.timer) clearTimeout(room.timer);

  if (room.currentIndex >= room.questions.length) {
    room.status = "FINISHED";
    room.questionDeadline = null;
    io.to(room.code).emit("room:state", serializeRoom(room));
    io.to(room.code).emit("room:finished", { standings: serializeRoom(room).players });
    return;
  }

  for (const player of room.players.values()) {
    player.answeredCurrent = false;
  }

  const q = room.questions[room.currentIndex]!;
  const durationMs = 20_000;
  room.questionDeadline = Date.now() + durationMs;

  io.to(room.code).emit("room:state", serializeRoom(room));
  // Never reveal correctAnswer while the round is active
  io.to(room.code).emit("room:question", {
    index: room.currentIndex,
    total: room.questions.length,
    questionText: q.questionText,
    options: q.options,
    deadline: room.questionDeadline,
  });

  room.timer = setTimeout(() => {
    io.to(room.code).emit("room:reveal", {
      index: room.currentIndex,
      correctAnswer: q.correctAnswer,
      standings: serializeRoom(room).players,
    });
    room.currentIndex += 1;
    room.timer = setTimeout(() => broadcastQuestion(room), 3000);
  }, durationMs);
}

io.on("connection", (socket: Socket) => {
  const user = socket.data as AuthSocketData;

  socket.on("room:create", async (payload: { questionCount?: number }, ack?: (res: unknown) => void) => {
    const count = Math.min(15, Math.max(3, Number(payload?.questionCount ?? 5)));
    const pool = await prisma.question.findMany({
      where: {
        publicationStatus: PublicationStatus.PUBLISHED,
        questionType: QuestionType.SINGLE_CHOICE,
      },
      take: 60,
      select: { id: true, questionText: true, optionsJson: true, correctAnswerJson: true },
    });

    const chosen: RoomQuestion[] = secureShuffle(pool)
      .slice(0, count)
      .filter((q) => Array.isArray(q.optionsJson))
      .map((q) => ({
        id: q.id,
        questionText: q.questionText,
        options: q.optionsJson as Array<{ id: string; text: string }>,
        correctAnswer: String(q.correctAnswerJson),
      }));

    if (chosen.length === 0) {
      ack?.({ ok: false, error: "No published single-choice questions available." });
      return;
    }

    const code = generateRoomCode();
    const room: RoomState = {
      code,
      hostUserId: user.userId,
      status: "LOBBY",
      players: new Map([
        [
          user.userId,
          {
            userId: user.userId,
            username: user.username,
            fullName: user.fullName,
            ready: true,
            score: 0,
            answeredCurrent: false,
          },
        ],
      ]),
      questions: chosen,
      currentIndex: 0,
      questionDeadline: null,
    };

    rooms.set(code, room);
    await socket.join(code);
    io.to(code).emit("room:state", serializeRoom(room));
    ack?.({ ok: true, room: serializeRoom(room) });
  });

  socket.on("room:join", async (payload: { code?: string }, ack?: (res: unknown) => void) => {
    const code = String(payload?.code ?? "").trim().toUpperCase();
    const room = rooms.get(code);
    if (!room) {
      ack?.({ ok: false, error: "Room not found." });
      return;
    }
    if (room.players.size >= 20 && !room.players.has(user.userId)) {
      ack?.({ ok: false, error: "Room is full." });
      return;
    }

    if (!room.players.has(user.userId)) {
      room.players.set(user.userId, {
        userId: user.userId,
        username: user.username,
        fullName: user.fullName,
        ready: false,
        score: 0,
        answeredCurrent: false,
      });
    }

    await socket.join(code);
    io.to(code).emit("room:state", serializeRoom(room));
    ack?.({ ok: true, room: serializeRoom(room) });
  });

  socket.on("room:ready", (payload: { code?: string; ready?: boolean }) => {
    const room = rooms.get(String(payload?.code ?? "").toUpperCase());
    if (!room) return;
    const p = room.players.get(user.userId);
    if (!p) return;
    p.ready = Boolean(payload?.ready);
    io.to(room.code).emit("room:state", serializeRoom(room));
  });

  socket.on("room:start", (payload: { code?: string }, ack?: (res: unknown) => void) => {
    const room = rooms.get(String(payload?.code ?? "").toUpperCase());
    if (!room) {
      ack?.({ ok: false, error: "Room not found." });
      return;
    }
    if (room.hostUserId !== user.userId) {
      ack?.({ ok: false, error: "Only the host can start the room." });
      return;
    }
    if (room.status !== "LOBBY") {
      ack?.({ ok: false, error: "Room already started." });
      return;
    }

    room.status = "ACTIVE";
    room.currentIndex = 0;
    broadcastQuestion(room);
    ack?.({ ok: true });
  });

  socket.on("room:answer", (payload: { code?: string; answer?: string }) => {
    const room = rooms.get(String(payload?.code ?? "").toUpperCase());
    if (!room || room.status !== "ACTIVE" || !room.questionDeadline) return;
    if (Date.now() > room.questionDeadline) return;

    const player = room.players.get(user.userId);
    if (!player || player.answeredCurrent) return;
    player.answeredCurrent = true;

    const q = room.questions[room.currentIndex];
    if (q && String(payload?.answer) === q.correctAnswer) {
      const timeBonus = Math.max(0, Math.round((room.questionDeadline - Date.now()) / 200));
      player.score += 100 + timeBonus;
    }

    io.to(room.code).emit("room:state", serializeRoom(room));
  });
});

httpServer.listen(PORT, () => {
  console.log(`[QuizApp Realtime] Authenticated Socket.IO server listening on http://localhost:${PORT}`);
});
