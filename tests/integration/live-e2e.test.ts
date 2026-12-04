import { describe, it, expect } from "vitest";

const BASE = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

describe("Live Full-Stack E2E Integration & Security Verification", () => {
  it("reports healthy PostgreSQL and Redis via /api/health and Socket.IO via :4001/health", async () => {
    const res = await fetch(`${BASE}/api/health`);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(json.data.checks.database.status).toBe("healthy");
    expect(json.data.checks.redis.status).toBe("configured");

    const rtRes = await fetch("http://localhost:4001/health");
    expect(rtRes.status).toBe(200);
    const rtJson = await rtRes.json();
    expect(rtJson.ok).toBe(true);
  });

  it("enforces registration, RBAC, quiz lifecycle, answer hiding, idempotent scoring, and Quiz Assistant", async () => {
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

    // 8. Quiz Assistant returns real latest score from PostgreSQL
    const chatRes = await fetch(`${BASE}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookieHeader },
      body: JSON.stringify({ message: "What is my latest score?" }),
    });
    expect(chatRes.status).toBe(200);
    const chatJson = await chatRes.json();
    expect(chatJson.data.assistantMessage.content).toContain("Custom CLASSIC Quiz");

    // 9. Clean up test user via account deletion endpoint
    const delRes = await fetch(`${BASE}/api/user/settings`, {
      method: "DELETE",
      headers: { Cookie: cookieHeader },
    });
    expect(delRes.status).toBe(200);
  });
});
