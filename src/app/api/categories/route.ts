import { prisma } from "@/lib/db/prisma";
import { apiError, apiSuccess, createRequestId } from "@/lib/api-response";

export async function GET() {
  const requestId = createRequestId();
  try {
    const categories = await prisma.category.findMany({
      where: { isActive: true },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        icon: true,
        _count: { select: { questions: true } },
      },
    });
    return apiSuccess({ categories }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}
