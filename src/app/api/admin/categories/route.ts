import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getClientMetadata, requireApiAdmin } from "@/lib/auth/session";
import { categorySchema } from "@/lib/validation/schemas";
import { slugify } from "@/lib/utils";
import { recordAuditLog } from "@/lib/audit/logger";
import { apiError, apiSuccess, AppError, createRequestId } from "@/lib/api-response";

export async function GET() {
  const requestId = createRequestId();
  try {
    await requireApiAdmin();
    const categories = await prisma.category.findMany({
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      include: {
        _count: { select: { questions: true, quizzes: true } },
      },
    });
    return apiSuccess({ categories }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

export async function POST(req: NextRequest) {
  const requestId = createRequestId();
  try {
    const admin = await requireApiAdmin();
    const { ipAddress } = await getClientMetadata();
    const body = await req.json();
    const parsed = categorySchema.parse(body);

    const slug = slugify(parsed.name);
    const exists = await prisma.category.findFirst({
      where: { OR: [{ name: parsed.name }, { slug }] },
    });
    if (exists) {
      throw new AppError("A category with this name already exists.", 409, "DUPLICATE_CATEGORY");
    }

    const category = await prisma.category.create({
      data: {
        name: parsed.name,
        slug,
        description: parsed.description ?? null,
        icon: parsed.icon ?? "BookOpen",
        displayOrder: parsed.displayOrder,
        isActive: parsed.isActive,
        parentId: parsed.parentId ?? null,
      },
    });

    await recordAuditLog({
      actorId: admin.id,
      actorRole: admin.role,
      action: "CATEGORY_CREATED",
      resource: "Category",
      resourceId: category.id,
      requestId,
      next: { name: category.name, slug: category.slug },
      ipAddress,
    });

    return apiSuccess({ category }, 201, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}
