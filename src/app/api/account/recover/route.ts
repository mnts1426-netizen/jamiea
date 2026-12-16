import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { FieldValue } from "firebase-admin/firestore";
import { adminAuth, adminDb, errorResponse, HttpError } from "@/lib/server/firebase-admin";
import { loginToEmail } from "@/lib/access";
import { normalizeCode } from "@/lib/recovery";

/* Sets a new password with the one-time recovery code the student saved from "My account".
   The code itself is never stored: only its SHA-256 hash, in users/{uid}/prefs/recovery. */

const Body = z.object({
  username: z.string().trim().min(3).max(120),
  code: z.string().trim().min(8).max(64),
  password: z.string().min(6).max(128),
});
const MAX_TRIES = 8;
const hash = (c: string) => createHash("sha256").update(normalizeCode(c)).digest();

export async function POST(req: Request) {
  try {
    const body = Body.parse(await req.json());
    const wrong = new HttpError(400, "wrong username or code");
    let uid: string;
    try {
      uid = (await adminAuth().getUserByEmail(loginToEmail(body.username))).uid;
    } catch {
      throw wrong;
    }
    const ref = adminDb().doc(`users/${uid}/prefs/recovery`);
    const saved = (await ref.get()).data();
    if (!saved?.hash) throw wrong;
    if (Number(saved.tries ?? 0) >= MAX_TRIES) throw new HttpError(429, "too many tries");

    const expected = Buffer.from(String(saved.hash), "hex");
    const given = hash(body.code);
    if (expected.length !== given.length || !timingSafeEqual(expected, given)) {
      await ref.update({ tries: FieldValue.increment(1) });
      throw wrong;
    }
    await adminAuth().updateUser(uid, { password: body.password });
    await ref.delete(); // one use only
    return Response.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
