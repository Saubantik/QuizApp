import { getCurrentUser } from "@/lib/auth/session";
import { apiError, apiSuccess, createRequestId } from "@/lib/api-response";

export async function GET() {
  const requestId = createRequestId();
  try {
    const user = await getCurrentUser();
    return apiSuccess({ user }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}
