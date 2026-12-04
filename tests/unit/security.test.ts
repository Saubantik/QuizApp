import { describe, it, expect } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { checkRateLimit } from "@/lib/auth/rate-limit";
import { generateTotpSetup, verifyTotpCode, generateRecoveryCodes, hashRecoveryCode } from "@/lib/auth/totp";
import { redactSensitive } from "@/lib/logger";
import * as OTPAuth from "otpauth";

describe("Security Controls Unit Verification", () => {
  it("hashes and verifies passwords using Argon2id", async () => {
    const hashed = await hashPassword("Str0ngPass!2026");
    expect(hashed).toContain("$argon2");
    expect(await verifyPassword(hashed, "Str0ngPass!2026")).toBe(true);
    expect(await verifyPassword(hashed, "WrongPassword")).toBe(false);
  });

  it("enforces rate limiting windows", async () => {
    const key = `test-limit-${Date.now()}`;
    expect((await checkRateLimit(key, 2, 60000)).allowed).toBe(true);
    expect((await checkRateLimit(key, 2, 60000)).allowed).toBe(true);
    expect((await checkRateLimit(key, 2, 60000)).allowed).toBe(false);
  });

  it("generates and validates TOTP 2FA secrets and hashed recovery codes", () => {
    const setup = generateTotpSetup("testuser");
    const totp = new OTPAuth.TOTP({
      issuer: "QuizApp",
      algorithm: "SHA1",
      digits: 6,
      period: 30,
      secret: OTPAuth.Secret.fromBase32(setup.secret),
    });
    const currentCode = totp.generate();
    expect(verifyTotpCode(setup.secret, currentCode)).toBe(true);
    expect(verifyTotpCode(setup.secret, "000000")).toBe(false);

    const codes = generateRecoveryCodes(4);
    expect(codes).toHaveLength(4);
    expect(hashRecoveryCode(codes[0]!)).toHaveLength(64);
  });

  it("redacts passwords, tokens, and secrets from structured logs", () => {
    const safe = redactSensitive({
      username: "admin",
      password: "secretValue",
      nested: { totpSecret: "BASE32SECRET", ok: true },
    }) as Record<string, unknown>;
    expect(safe.password).toBe("[REDACTED]");
    expect((safe.nested as Record<string, unknown>).totpSecret).toBe("[REDACTED]");
    expect(safe.username).toBe("admin");
  });
});
