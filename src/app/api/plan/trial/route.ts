import { createHash } from "node:crypto";
import { z } from "zod";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb, errorResponse, HttpError, requireStudent } from "@/lib/server/firebase-admin";

/* The 7-day trial of "متفوق": once per account and once per device.
   (A phone-number check can be added when Firebase is on the paid Blaze plan, which phone sign-in needs.) */

const TRIAL_DAYS = 7;
const Body = z.object({ deviceId: z.string().uuid() });

export async function POST(req: Request) {
  try {
    const student = await requireStudent(req);
    const { deviceId } = Body.parse(await req.json());
    const db = adminDb();
    const device = db.doc(`trials/${createHash("sha256").update(deviceId).digest("hex")}`);
    const user = db.doc(`users/${student.uid}`);
    const until = Date.now() + TRIAL_DAYS * 86_400_000;
    await db.runTransaction(async (tx) => {
      const [u, d] = await Promise.all([tx.get(user), tx.get(device)]);
      if (u.data()?.trialUsed) throw new HttpError(409, "trial already used");
      if (student.plan !== "free") throw new HttpError(409, "paid plan active");
      if (d.exists) throw new HttpError(409, "device already used");
      tx.set(device, { uid: student.uid, at: FieldValue.serverTimestamp() });
      tx.update(user, { plan: "premium", planUntil: until, planSource: "trial", trialUsed: true });
    });
    return Response.json({ until });
  } catch (e) {
    return errorResponse(e);
  }
}
