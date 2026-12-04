import { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { generateAssistantResponse } from "@/lib/assistant/engine";
import { apiError, apiSuccess, AppError, createRequestId } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  const requestId = createRequestId();
  try {
    const user = await requireApiUser();
    const { searchParams } = new URL(req.url);
    const conversationId = searchParams.get("conversationId");

    const conversations = await prisma.chatConversation.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: "desc" },
      take: 30,
      select: { id: true, title: true, updatedAt: true },
    });

    let activeId = conversationId ?? conversations[0]?.id ?? null;
    let messages: Array<{
      id: string;
      role: string;
      content: string;
      actionsJson: unknown;
      isAiGenerated: boolean;
      createdAt: Date;
    }> = [];

    if (activeId) {
      const conv = await prisma.chatConversation.findFirst({
        where: { id: activeId, userId: user.id },
        include: { messages: { orderBy: { createdAt: "asc" } } },
      });
      if (conv) {
        messages = conv.messages;
      } else {
        activeId = null;
      }
    }

    return apiSuccess({ conversations, activeConversationId: activeId, messages }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

export async function POST(req: NextRequest) {
  const requestId = createRequestId();
  try {
    const user = await requireApiUser();
    const body = await req.json();
    const message = String(body.message ?? "").trim();
    if (!message) throw new AppError("Message cannot be empty.", 400, "EMPTY_MESSAGE");

    let conversationId = typeof body.conversationId === "string" ? body.conversationId : null;

    if (conversationId) {
      const owned = await prisma.chatConversation.findFirst({
        where: { id: conversationId, userId: user.id },
        select: { id: true },
      });
      if (!owned) throw new AppError("Conversation not found.", 404, "NOT_FOUND");
    } else {
      const created = await prisma.chatConversation.create({
        data: {
          userId: user.id,
          title: message.slice(0, 48),
        },
      });
      conversationId = created.id;
    }

    const userMsg = await prisma.chatMessage.create({
      data: {
        conversationId,
        role: "user",
        content: message,
      },
    });

    const reply = await generateAssistantResponse(user.id, message);

    const assistantMsg = await prisma.chatMessage.create({
      data: {
        conversationId,
        role: "assistant",
        content: reply.content,
        actionsJson: reply.actions as unknown as Prisma.InputJsonValue,
        isAiGenerated: reply.isAiGenerated,
      },
    });

    await prisma.chatConversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() },
    });

    return apiSuccess(
      {
        conversationId,
        userMessage: userMsg,
        assistantMessage: assistantMsg,
      },
      200,
      requestId
    );
  } catch (error) {
    return apiError(error, requestId);
  }
}

export async function DELETE(req: NextRequest) {
  const requestId = createRequestId();
  try {
    const user = await requireApiUser();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("conversationId");
    if (id) {
      await prisma.chatConversation.deleteMany({
        where: { id, userId: user.id },
      });
    }
    return apiSuccess({ deleted: true }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}
