import { connection } from "next/server";
import { z } from "zod";
import { adminAuth, adminDb, errorResponse, HttpError, requireAdmin } from "@/lib/server/firebase-admin";
import { hashRecoveryCode, newRecoveryCode } from "@/lib/recovery";

/* For the owner, on a recovery request: what the account really holds, to compare with the student's
   answers, and a new one-time recovery code once they match. The code is shown once and only its
   hash is kept, as with the code a student saves themselves. */

export async function GET(req: Request) {
  await connection();
  try {
    await requireAdmin(req);
    const uid = new URL(req.url).searchParams.get("uid") ?? "";
    if (!/^[A-Za-z0-9]{10,128}$/.test(uid)) throw new HttpError(400, "bad uid");
    const [user, subjects] = await Promise.all([
      adminAuth().getUser(uid),
      adminDb().collection(`users/${uid}/subjects`).limit(30).get(),
    ]);
    return Response.json({
      subjects: subjects.docs.map((d) => String(d.data().name ?? "")).filter(Boolean),
      createdAt: user.metadata.creationTime ?? "",
      lastSignIn: user.metadata.lastSignInTime ?? "",
    });
  } catch (e) {
    return errorResponse(e);
  }
}

const Body = z.object({ uid: z.string().regex(/^[A-Za-z0-9]{10,128}$/), action: z.enum(["issue", "revoke"]) });

export async function POST(req: Request) {
  try {
    await requireAdmin(req);
    const { uid, action } = Body.parse(await req.json());
    await adminAuth().getUser(uid); // throws if the account is gone
    if (action === "revoke") {
      await adminAuth().revokeRefreshTokens(uid);
      return Response.json({ ok: true });
    }
    const code = newRecoveryCode();
    await adminDb().doc(`users/${uid}/prefs/recovery`).set({ hash: await hashRecoveryCode(code), tries: 0, createdAt: Date.now(), by: "support" });
    return Response.json({ code });
  } catch (e) {
    return errorResponse(e);
  }
}
