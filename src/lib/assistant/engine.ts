import { prisma } from "@/lib/db/prisma";
import { AttemptStatus } from "@prisma/client";
import { formatLabel } from "@/lib/utils";

export interface AssistantAction {
  label: string;
  href: string;
}

export interface AssistantReply {
  content: string;
  actions: AssistantAction[];
  isAiGenerated: boolean;
}

export type DetectedIntent =
  | "GREETING"
  | "LATEST_SCORE"
  | "BEST_SCORE"
  | "AVERAGE_SCORE"
  | "WEAK_TOPICS"
  | "UPCOMING_EXAMS"
  | "ASSIGNMENTS"
  | "RECOMMEND_QUIZ"
  | "LEADERBOARD"
  | "ACHIEVEMENTS"
  | "STUDY_TIPS"
  | "NAVIGATION"
  | "HELP";

export function detectIntent(message: string): DetectedIntent {
  const text = message.toLowerCase().trim();
  if (/^(hi|hello|hey|good morning|good evening|greetings)\b/.test(text)) return "GREETING";
  if (/(latest|last|recent).*(score|quiz|result|attempt)/.test(text)) return "LATEST_SCORE";
  if (/(best|highest|top|personal best).*(score|result)/.test(text)) return "BEST_SCORE";
  if (/(average|avg|overall|summary|performance|stats|progress)/.test(text)) return "AVERAGE_SCORE";
  if (/(weak|improve|struggl|mistake|bad at|lowest|focus)/.test(text)) return "WEAK_TOPICS";
  if (/(exam|examination|test schedule|upcoming exam)/.test(text)) return "UPCOMING_EXAMS";
  if (/(assignment|homework|deadline|due)/.test(text)) return "ASSIGNMENTS";
  if (/(recommend|suggest|what quiz|next quiz|practice)/.test(text)) return "RECOMMEND_QUIZ";
  if (/(leaderboard|rank|ranking|top players)/.test(text)) return "LEADERBOARD";
  if (/(achievement|badge|xp|level|streak)/.test(text)) return "ACHIEVEMENTS";
  if (/(study|plan|tips|how to prepare|revision|flashcard)/.test(text)) return "STUDY_TIPS";
  if (/(where|navigate|find|go to|open|settings|profile|history)/.test(text)) return "NAVIGATION";
  return "HELP";
}

/**
 * Generates an authorized, database-backed local response for the signed-in user.
 * Strictly excludes unpublished examination results to protect exam integrity.
 */
export async function generateAssistantResponse(
  userId: string,
  userMessage: string
): Promise<AssistantReply> {
  const intent = detectIntent(userMessage);

  // Only completed & published attempts (never unpublished examination attempts)
  const publishedFilter = {
    userId,
    status: { in: [AttemptStatus.GRADED, AttemptStatus.PUBLISHED] },
    OR: [
      { examinationId: null },
      { publishedAt: { not: null } },
    ],
  };

  switch (intent) {
    case "GREETING":
      return {
        content:
          "Hello! I am Quiz Assistant. I can check your latest and best scores, summarize your weak topics, show upcoming examinations or assignments, and recommend your next quiz. What would you like to check?",
        actions: [
          { label: "Start a Quiz", href: "/user/quizzes" },
          { label: "Custom Quiz Builder", href: "/user/custom-quiz" },
          { label: "View Analytics", href: "/user/analytics" },
        ],
        isAiGenerated: false,
      };

    case "LATEST_SCORE": {
      const latest = await prisma.attempt.findFirst({
        where: publishedFilter,
        orderBy: { submittedAt: "desc" },
        select: { id: true, title: true, percentage: true, correctCount: true, totalQuestions: true, passed: true, submittedAt: true },
      });
      if (!latest) {
        return {
          content: "You haven't completed any published quizzes yet. Start your first quiz to build your score history!",
          actions: [{ label: "Explore Quizzes", href: "/user/quizzes" }],
          isAiGenerated: false,
        };
      }
      return {
        content: `Your most recent completed attempt was "${latest.title}" with ${Number(latest.percentage).toFixed(1)}% (${latest.correctCount}/${latest.totalQuestions} correct — ${latest.passed ? "Passed" : "Needs Review"}).`,
        actions: [
          { label: "View Detailed Result", href: `/user/results/${latest.id}` },
          { label: "Score History", href: "/user/history" },
        ],
        isAiGenerated: false,
      };
    }

    case "BEST_SCORE": {
      const best = await prisma.attempt.findFirst({
        where: publishedFilter,
        orderBy: { percentage: "desc" },
        select: { id: true, title: true, percentage: true, correctCount: true, totalQuestions: true },
      });
      if (!best) {
        return {
          content: "No completed quizzes recorded yet. Complete a quiz to set your first personal best!",
          actions: [{ label: "Browse Quizzes", href: "/user/quizzes" }],
          isAiGenerated: false,
        };
      }
      return {
        content: `Your personal best is ${Number(best.percentage).toFixed(1)}% on "${best.title}" (${best.correctCount}/${best.totalQuestions} correct).`,
        actions: [{ label: "Inspect Best Attempt", href: `/user/results/${best.id}` }],
        isAiGenerated: false,
      };
    }

    case "AVERAGE_SCORE": {
      const agg = await prisma.attempt.aggregate({
        where: publishedFilter,
        _count: { id: true },
        _avg: { percentage: true, accuracy: true },
      });
      if (agg._count.id === 0) {
        return {
          content: "You don't have any completed attempts yet. Once you finish a quiz, I can compute your real average score and accuracy.",
          actions: [{ label: "Take Your First Quiz", href: "/user/quizzes" }],
          isAiGenerated: false,
        };
      }
      return {
        content: `Across ${agg._count.id} completed assessment(s), your average score is ${Number(agg._avg.percentage ?? 0).toFixed(1)}% with an overall answer accuracy of ${Number(agg._avg.accuracy ?? 0).toFixed(1)}%.`,
        actions: [
          { label: "Open Analytics Dashboard", href: "/user/analytics" },
          { label: "View Score History", href: "/user/history" },
        ],
        isAiGenerated: false,
      };
    }

    case "WEAK_TOPICS": {
      const masteries = await prisma.topicMastery.findMany({
        where: { userId, totalAnswered: { gte: 3 } },
        orderBy: { accuracy: "asc" },
        take: 3,
        include: { category: { select: { name: true } } },
      });
      if (masteries.length === 0) {
        return {
          content: "You need at least 3 answered questions in a category before I can reliably identify weak topics. Try a mixed-category quiz to gather baseline data!",
          actions: [{ label: "Build a Custom Quiz", href: "/user/custom-quiz" }],
          isAiGenerated: false,
        };
      }
      const list = masteries
        .map((m) => `• ${m.category.name}: ${Number(m.accuracy).toFixed(1)}% accuracy (${m.totalCorrect}/${m.totalAnswered})`)
        .join("\n");
      return {
        content: `Based on your recorded answers, here are the topics that would benefit most from revision:\n${list}\n\nTry Review Mistakes mode or targeted practice to strengthen these areas.`,
        actions: [
          { label: "Open Revision & Flashcards", href: "/user/revision" },
          { label: "Custom Practice Quiz", href: "/user/custom-quiz" },
        ],
        isAiGenerated: false,
      };
    }

    case "UPCOMING_EXAMS": {
      const now = new Date();
      const exams = await prisma.examination.findMany({
        where: {
          status: { in: ["SCHEDULED", "ACTIVE"] },
          scheduledEnd: { gte: now },
          OR: [
            { assignToAll: true },
            { assignments: { some: { userId } } },
            { classroom: { members: { some: { userId } } } },
          ],
        },
        orderBy: { scheduledStart: "asc" },
        take: 5,
        select: { title: true, subject: true, scheduledStart: true, status: true },
      });
      if (exams.length === 0) {
        return {
          content: "You have no upcoming or active examinations assigned right now.",
          actions: [{ label: "Open Examination Portal", href: "/user/examinations" }],
          isAiGenerated: false,
        };
      }
      const lines = exams
        .map((e) => `• ${e.title} (${e.subject}) — ${formatLabel(e.status)} (${e.scheduledStart.toUTCString()})`)
        .join("\n");
      return {
        content: `Here are your upcoming/active examinations:\n${lines}`,
        actions: [{ label: "Go to Examinations", href: "/user/examinations" }],
        isAiGenerated: false,
      };
    }

    case "ASSIGNMENTS": {
      const memberships = await prisma.classroomMember.findMany({
        where: { userId },
        select: { classroomId: true },
      });
      const classroomIds = memberships.map((m) => m.classroomId);
      const assignments = await prisma.assignment.findMany({
        where: {
          classroomId: { in: classroomIds },
          isPublished: true,
          dueAt: { gte: new Date() },
        },
        orderBy: { dueAt: "asc" },
        take: 5,
        include: { classroom: { select: { name: true } } },
      });
      if (assignments.length === 0) {
        return {
          content: "You have no pending upcoming classroom assignments at the moment.",
          actions: [
            { label: "View Assignments", href: "/user/assignments" },
            { label: "My Classrooms", href: "/user/classrooms" },
          ],
          isAiGenerated: false,
        };
      }
      const lines = assignments
        .map((a) => `• ${a.title} (${a.classroom.name}) — Due ${a.dueAt.toUTCString()}`)
        .join("\n");
      return {
        content: `Upcoming assignments:\n${lines}`,
        actions: [{ label: "Open Assignments", href: "/user/assignments" }],
        isAiGenerated: false,
      };
    }

    case "RECOMMEND_QUIZ": {
      const quizzes = await prisma.quiz.findMany({
        where: { publicationStatus: "PUBLISHED", isPublic: true },
        orderBy: { createdAt: "desc" },
        take: 3,
        include: { category: { select: { name: true } } },
      });
      if (quizzes.length === 0) {
        return {
          content: "You can generate a tailored practice session right away using the Custom Quiz Builder.",
          actions: [{ label: "Custom Quiz Builder", href: "/user/custom-quiz" }],
          isAiGenerated: false,
        };
      }
      const lines = quizzes
        .map((q) => `• ${q.title} (${q.category?.name ?? "Mixed"}, ${q.questionCount} questions)`)
        .join("\n");
      return {
        content: `Here are some published quizzes you can try next:\n${lines}`,
        actions: [
          { label: "Browse All Quizzes", href: "/user/quizzes" },
          { label: "Custom Quiz Builder", href: "/user/custom-quiz" },
        ],
        isAiGenerated: false,
      };
    }

    case "LEADERBOARD": {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { rankingPoints: true, xp: true, level: true },
      });
      const higherCount = user
        ? await prisma.user.count({
            where: { role: "USER", status: "ACTIVE", rankingPoints: { gt: user.rankingPoints } },
          })
        : 0;
      return {
        content: `You currently have ${user?.rankingPoints ?? 0} ranking points (${user?.xp ?? 0} XP, Level ${user?.level ?? 1}), placing you at rank #${higherCount + 1} on the global leaderboard.`,
        actions: [{ label: "Open Leaderboard", href: "/user/leaderboard" }],
        isAiGenerated: false,
      };
    }

    case "ACHIEVEMENTS": {
      const [unlocked, user] = await Promise.all([
        prisma.userAchievement.count({ where: { userId } }),
        prisma.user.findUnique({
          where: { id: userId },
          select: { xp: true, level: true, currentStreak: true, longestStreak: true },
        }),
      ]);
      return {
        content: `You are Level ${user?.level ?? 1} with ${user?.xp ?? 0} XP, ${unlocked} unlocked achievement(s), and a current learning streak of ${user?.currentStreak ?? 0} day(s) (longest: ${user?.longestStreak ?? 0}).`,
        actions: [{ label: "View Achievements & Goals", href: "/user/achievements" }],
        isAiGenerated: false,
      };
    }

    case "STUDY_TIPS":
      return {
        content:
          "Effective revision tips on QuizApp:\n1. Use Practice Mode for immediate explanations without affecting ranked scores.\n2. Review your incorrect answers regularly using the Revision & Flashcards spaced-repetition queue.\n3. Schedule 20–30 minute focused sessions in your Study Planner and export them to your calendar.",
        actions: [
          { label: "Open Study Planner", href: "/user/study-planner" },
          { label: "Revision & Flashcards", href: "/user/revision" },
        ],
        isAiGenerated: false,
      };

    case "NAVIGATION":
      return {
        content:
          "You can jump directly to any section from the sidebar or use the quick links below: Dashboard, Quizzes, Custom Quiz Builder, Examinations, Classrooms, Score History, Analytics, Leaderboard, and Settings.",
        actions: [
          { label: "Dashboard", href: "/user/dashboard" },
          { label: "Quizzes", href: "/user/quizzes" },
          { label: "Settings", href: "/user/settings" },
        ],
        isAiGenerated: false,
      };

    default: {
      const aiReply = await tryOptionalAiExplanation(userMessage);
      if (aiReply) {
        return {
          content: aiReply,
          actions: [
            { label: "Explore Quizzes", href: "/user/quizzes" },
            { label: "Custom Practice Quiz", href: "/user/custom-quiz" },
          ],
          isAiGenerated: true,
        };
      }
      return {
        content:
          "I can help you with:\n• Latest score, personal best, and average performance\n• Identifying weak topics for revision\n• Upcoming examinations and classroom assignments\n• Quiz recommendations, study tips, and leaderboard rank\n\nTry asking: \"What is my latest score?\" or \"Which topics should I improve?\"",
        actions: [
          { label: "Explore Quizzes", href: "/user/quizzes" },
          { label: "My Analytics", href: "/user/analytics" },
          { label: "Examinations", href: "/user/examinations" },
        ],
        isAiGenerated: false,
      };
    }
  }
}

/**
 * Optional server-side LLM adapter (Ollama or OpenAI-compatible).
 * Disabled unless AI_PROVIDER is explicitly configured in environment variables.
 * Never receives database secrets, other users' data, or unpublished exam answers.
 */
async function tryOptionalAiExplanation(userMessage: string): Promise<string | null> {
  const provider = (process.env.AI_PROVIDER ?? "").trim().toLowerCase();
  if (!provider) return null;

  const systemPrompt =
    "You are Quiz Assistant, an educational tutor inside QuizApp. Give concise, accurate explanations of academic concepts and study tips. Never claim access to unpublished examination answers or private user records.";

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    if (provider === "ollama") {
      const baseUrl = (process.env.OLLAMA_BASE_URL ?? "http://localhost:11434").replace(/\/+$/, "");
      const model = process.env.AI_MODEL || "llama3.2";
      const res = await fetch(`${baseUrl}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          model,
          stream: false,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userMessage.slice(0, 1000) },
          ],
        }),
      });
      if (!res.ok) return null;
      const json = (await res.json()) as { message?: { content?: string } };
      return json.message?.content?.trim() || null;
    }

    if (provider === "openai" && process.env.AI_API_KEY) {
      const baseUrl = (process.env.AI_BASE_URL ?? "https://api.openai.com/v1").replace(/\/+$/, "");
      const model = process.env.AI_MODEL || "gpt-4o-mini";
      const res = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.AI_API_KEY}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          model,
          max_tokens: 350,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userMessage.slice(0, 1000) },
          ],
        }),
      });
      if (!res.ok) return null;
      const json = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      return json.choices?.[0]?.message?.content?.trim() || null;
    }
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
  return null;
}
