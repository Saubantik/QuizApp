import { NextRequest } from "next/server";
import nodemailer from "nodemailer";
import { prisma } from "@/lib/db/prisma";
import { forgotPasswordSchema } from "@/lib/validation/schemas";
import { generateSecureToken, hashToken, getClientMetadata } from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/auth/rate-limit";
import { logger } from "@/lib/logger";
import { apiError, apiSuccess, AppError, createRequestId } from "@/lib/api-response";

export async function POST(req: NextRequest) {
  const requestId = createRequestId();
  try {
    const { ipAddress } = await getClientMetadata();
    const limit = await checkRateLimit(`forgot:${ipAddress ?? "local"}`, 5, 15 * 60 * 1000);
    if (!limit.allowed) {
      throw new AppError("Too many recovery requests. Try again later.", 429, "RATE_LIMITED");
    }

    const body = await req.json();
    const parsed = forgotPasswordSchema.parse(body);

    const user = await prisma.user.findUnique({
      where: { email: parsed.email },
      select: { id: true, email: true, fullName: true },
    });

    if (user) {
      const rawToken = generateSecureToken(32);
      const tokenHash = hashToken(rawToken);
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

      await prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt,
        },
      });

      const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
      const resetUrl = `${appUrl}/reset-password?token=${rawToken}`;

      // Send via configured SMTP / Mailpit if available; never expose token in HTTP response
      if (process.env.SMTP_HOST) {
        try {
          const transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port: Number(process.env.SMTP_PORT ?? 1025),
            secure: false,
            ...(process.env.SMTP_USER
              ? { auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } }
              : {}),
          });
          await transporter.sendMail({
            from: process.env.SMTP_FROM ?? "no-reply@quizapp.local",
            to: user.email,
            subject: "QuizApp Password Reset",
            text: `Hello ${user.fullName},\n\nReset your QuizApp password using the link below (valid for 1 hour):\n${resetUrl}\n\nIf you did not request this, ignore this email.`,
          });
        } catch (mailErr) {
          logger.warn("SMTP delivery unavailable for password reset", {
            requestId,
            error: mailErr instanceof Error ? mailErr.message : String(mailErr),
          });
        }
      }
    }

    // Always return identical message to prevent email enumeration
    return apiSuccess(
      {
        message:
          "If an account exists for that email address, password reset instructions have been dispatched.",
      },
      200,
      requestId
    );
  } catch (error) {
    return apiError(error, requestId);
  }
}
