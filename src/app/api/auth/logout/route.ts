import { revokeCurrentSession } from "@/lib/auth/session";
import { apiError, apiSuccess, createRequestId } from "@/lib/api-response";

export async function POST() {
  const requestId = createRequestId();
  try {
    await revokeCurrentSession();
    return apiSuccess({ loggedOut: true }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}
