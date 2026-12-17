import { z } from "zod";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb, errorResponse, HttpError, requireStudent } from "@/lib/server/firebase-admin";
import { myCode, REF_DAYS } from "@/lib/server/referral";

/* "mine": the student's invite code and how it has done. "claim": a new account records the code it signed up with. */

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("mine") }),
  z.object({ action: z.literal("claim"), code: z.string().regex(/^[a-z0-9]{7}$/) }),
]);

const CLAIM_WINDOW_MS = 3 * 24 * 60 * 60 * 1000;

export async function POST(req: Request) {
  try {
    const student = await requireStudent(req);
    const { uid } = student;
    const body = Body.parse(await req.json());
    const db = adminDb();

    if (body.action === "mine") {
      const code = await myCode(uid);
      const p = (await db.doc(`users/${uid}`).get()).data() ?? {};
      return Response.json({ code, signups: Number(p.refSignups ?? 0), paid: Number(p.refPaid ?? 0), days: Number(p.refDays ?? 0), perFriend: REF_DAYS });
    }

    // Only a new account, once, and never with its own code.
    if (!student.createdAt || Date.now() - student.createdAt > CLAIM_WINDOW_MS) throw new HttpError(409, "too late");
    const owner = (await db.doc(`refCodes/${body.code}`).get()).data()?.uid;
    if (typeof owner !== "string" || owner === uid) throw new HttpError(404, "unknown code");
    const me = db.doc(`users/${uid}`);
    const done = await db.runTransaction(async (tx) => {
      const p = (await tx.get(me)).data();
      if (!p || p.referredBy) return false;
      tx.update(me, { referredBy: owner });
      tx.update(db.doc(`users/${owner}`), { refSignups: FieldValue.increment(1) });
      return true;
    });
    return Response.json({ ok: done });
  } catch (e) {
    return errorResponse(e);
  }
}
