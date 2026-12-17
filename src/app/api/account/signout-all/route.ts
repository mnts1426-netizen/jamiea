import { z } from "zod";
import { adminAuth, adminDb, errorResponse, HttpError } from "@/lib/server/firebase-admin";

/* "Sign out of the other devices", from the account's main device only. Every session is revoked and
   signOutAt is saved: any sign-in older than it is refused by the server and by the data rules, and the
   other devices' pages sign out at once. The main device signs in again straight after (the page proves the
   password again), so it stays signed in. */

const Body = z.object({ deviceId: z.string().regex(/^[a-z0-9-]{16,64}$/) });

export async function POST(req: Request) {
  try {
    const header = req.headers.get("authorization") ?? "";
    const decoded = await adminAuth().verifyIdToken(header.replace(/^Bearer /, "")).catch(() => {
      throw new HttpError(401, "invalid token");
    });
    const { deviceId } = Body.parse(await req.json().catch(() => ({})));
    const ref = adminDb().doc(`users/${decoded.uid}`);
    if ((await ref.get()).data()?.primaryDevice !== deviceId) throw new HttpError(403, "main device only");
    await adminAuth().revokeRefreshTokens(decoded.uid);
    // A little after the revocation, so a sign-in made one second later is clearly newer.
    const at = Date.now();
    await ref.update({ signOutAt: at });
    return Response.json({ ok: true, at });
  } catch (e) {
    return errorResponse(e);
  }
}
