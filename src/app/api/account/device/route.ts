import { z } from "zod";
import { adminAuth, adminDb, errorResponse, HttpError } from "@/lib/server/firebase-admin";

/* The account's main device. The first device that opens the account becomes it; another device can take
   its place only right after the student proves the password again (a sign-in from the last 5 minutes).
   Only the main device can sign the other devices out. */

const Body = z.object({
  action: z.enum(["register", "claim"]),
  deviceId: z.string().regex(/^[a-z0-9-]{16,64}$/),
});

export async function POST(req: Request) {
  try {
    const header = req.headers.get("authorization") ?? "";
    const decoded = await adminAuth().verifyIdToken(header.replace(/^Bearer /, "")).catch(() => {
      throw new HttpError(401, "invalid token");
    });
    const { action, deviceId } = Body.parse(await req.json());
    const ref = adminDb().doc(`users/${decoded.uid}`);
    if (action === "claim") {
      if (Date.now() - decoded.auth_time * 1000 > 5 * 60 * 1000) throw new HttpError(403, "sign in again");
      await ref.update({ primaryDevice: deviceId });
      return Response.json({ primary: true });
    }
    const primary = await adminDb().runTransaction(async (tx) => {
      const profile = (await tx.get(ref)).data();
      if (!profile) throw new HttpError(404, "no profile");
      if (!profile.primaryDevice) {
        tx.update(ref, { primaryDevice: deviceId });
        return true;
      }
      return profile.primaryDevice === deviceId;
    });
    return Response.json({ primary });
  } catch (e) {
    return errorResponse(e);
  }
}
