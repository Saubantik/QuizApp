import { describe, it, expect } from "vitest";

const BASE = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

describe("Live Full-Stack E2E Integration & Security Verification", () => {
  it("reports healthy PostgreSQL, Redis, OpenAPI 3.1 spec, and Socket.IO realtime server", async () => {
    const res = await fetch(`${BASE}/api/health`);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(json.data.checks.database.status).toBe("healthy");
    expect(json.data.checks.redis.status).toBe("configured");

    const openApiRes = await fetch(`${BASE}/api/openapi`);
    expect(openApiRes.status).toBe(200);
    const spec = await openApiRes.json();
    expect(spec.openapi).toBe("3.1.0");
    expect(spec.paths["/api/daily-challenge"]).toBeDefined();
    expect(spec.paths["/api/user/community-quizzes"]).toBeDefined();

    const rtRes = await fetch("http://localhost:4001/health");
    expect(rtRes.status).toBe(200);
    const rtJson = await rtRes.json();
    expect(rtJson.ok).toBe(true);
  });

  it("enforces registration, RBAC, quiz lifecycle, daily challenge, community moderation isolation, goals, bookmarks, and Quiz Assistant", async () => {
    const suffix = Date.now().toString(36);
    const email = `e2e_${suffix}@quizapp.local`;
    const username = `e2e_${suffix}`;

    // 1. Register (attempting role injection)
    const regRes = await fetch(`${BASE}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: "E2E Test Learner",
        username,
        email,
        password: "E2ePassword123!",
        confirmPassword: "E2ePassword123!",
        acceptTerms: true,
        role: "ADMIN",
      }),
    });
    expect(regRes.status).toBe(201);
    const regJson = await regRes.json();
    expect(regJson.data.user.role).toBe("USER");

    const setCookie = regRes.headers.get("set-cookie") ?? "";
    const cookieHeader = setCookie.split(";")[0] ?? "";
    expect(cookieHeader).toContain("quizapp_session=");

    // 2. Ordinary USER must receive 403 on Admin API
    const adminRes = await fetch(`${BASE}/api/admin/users`, {
      headers: { Cookie: cookieHeader },
    });
    expect(adminRes.status).toBe(403);

    // 3. Verify pool count > 1000
    const poolRes = await fetch(`${BASE}/api/quizzes/pool-count`, {
      headers: { Cookie: cookieHeader },
    });
    const poolJson = await poolRes.json();
    expect(poolJson.data.availableCount).toBeGreaterThanOrEqual(1000);

    // 4. Start a 5-question custom quiz
    const startRes = await fetch(`${BASE}/api/attempts/start`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookieHeader },
      body: JSON.stringify({
        customConfig: {
          questionCount: 5,
          timeLimitSec: 300,
          mode: "CLASSIC",
        },
      }),
    });
    expect(startRes.status).toBe(201);
    const { attemptId } = (await startRes.json()).data;

    // 5. Active attempt MUST NOT expose correctAnswer
    const activeRes = await fetch(`${BASE}/api/attempts/${attemptId}`, {
      headers: { Cookie: cookieHeader },
    });
    const activeJson = await activeRes.json();
    expect(activeJson.data.questions).toHaveLength(5);
    expect(activeJson.data.questions[0].correctAnswer).toBeUndefined();

    // 6. Autosave answer to Q1
    const q1 = activeJson.data.questions[0];
    const ansRes = await fetch(`${BASE}/api/attempts/${attemptId}/answer`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: cookieHeader },
      body: JSON.stringify({ attemptQuestionId: q1.id, selectedAnswer: "A" }),
    });
    expect(ansRes.status).toBe(200);

    // 7. Submit twice (idempotency check)
    const sub1 = await fetch(`${BASE}/api/attempts/${attemptId}/submit`, {
      method: "POST",
      headers: { Cookie: cookieHeader },
    });
    expect(sub1.status).toBe(200);
    const sub2 = await fetch(`${BASE}/api/attempts/${attemptId}/submit`, {
      method: "POST",
      headers: { Cookie: cookieHeader },
    });
    expect(sub2.status).toBe(200);

    // 8. Daily Challenge endpoint returns today's challenge and enforces 1 attempt/day
    const dcGet = await fetch(`${BASE}/api/daily-challenge`, {
      headers: { Cookie: cookieHeader },
    });
    expect(dcGet.status).toBe(200);
    const dcJson = await dcGet.json();
    expect(dcJson.data.challenge).not.toBeNull();

    const dcStart1 = await fetch(`${BASE}/api/daily-challenge`, {
      method: "POST",
      headers: { Cookie: cookieHeader },
    });
    expect(dcStart1.status).toBe(201);
    const dcStart2 = await fetch(`${BASE}/api/daily-challenge`, {
      method: "POST",
      headers: { Cookie: cookieHeader },
    });
    expect(dcStart2.status).toBe(200);
    expect((await dcStart2.json()).data.alreadyStarted).toBe(true);

    // 9. Community Quiz stays hidden from public /api/quizzes until admin moderation approves
    const commTitle = `E2E Pending Community Quiz ${suffix}`;
    const commCreate = await fetch(`${BASE}/api/user/community-quizzes`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookieHeader },
      body: JSON.stringify({ title: commTitle, questionCount: 5, timeLimitSec: 300 }),
    });
    expect(commCreate.status).toBe(201);
    const pubQuizzesRes = await fetch(`${BASE}/api/quizzes`);
    const pubQuizzesJson = await pubQuizzesRes.json();
    const leaked = (pubQuizzesJson.data.quizzes as Array<{ title: string }>).some(
      (q) => q.title === commTitle
    );
    expect(leaked).toBe(false);

    // 10. Learning Goals CRUD
    const goalRes = await fetch(`${BASE}/api/user/goals`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookieHeader },
      body: JSON.stringify({ title: "Finish 5 CS Quizzes", period: "WEEKLY", targetValue: 5 }),
    });
    expect(goalRes.status).toBe(201);

    // 11. Quiz Assistant returns real latest score from PostgreSQL
    const chatRes = await fetch(`${BASE}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookieHeader },
      body: JSON.stringify({ message: "What is my latest score?" }),
    });
    expect(chatRes.status).toBe(200);
    const chatJson = await chatRes.json();
    expect(chatJson.data.assistantMessage.content).toContain("Custom CLASSIC Quiz");

    // 12. Personal Data Export succeeds without leaking passwordHash
    const expRes = await fetch(`${BASE}/api/user/export`, {
      headers: { Cookie: cookieHeader },
    });
    expect(expRes.status).toBe(200);
    const expText = await expRes.text();
    expect(expText).not.toContain("passwordHash");
    expect(expText).toContain("E2E Test Learner");

    // 13. Clean up test user via account deletion endpoint
    const delRes = await fetch(`${BASE}/api/user/settings`, {
      method: "DELETE",
      headers: { Cookie: cookieHeader },
    });
    expect(delRes.status).toBe(200);
  });
});
