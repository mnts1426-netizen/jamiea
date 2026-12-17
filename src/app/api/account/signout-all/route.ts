import { adminAuth, errorResponse, requireUser } from "@/lib/server/firebase-admin";

/* "Sign out of all devices": revokes every refresh token, so other devices lose the account once
   their current sign-in token runs out (an hour at most). */
export async function POST(req: Request) {
  try {
    const uid = await requireUser(req);
    await adminAuth().revokeRefreshTokens(uid);
    return Response.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
