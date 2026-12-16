import { z } from "zod";
import { adminAuth, adminDb, errorResponse, HttpError, requireUser } from "@/lib/server/firebase-admin";

/* "Delete my account": the student's files in storage, all their data in Firestore, then the sign-in itself. */

const Body = z.object({ confirm: z.literal(true) });

export async function POST(req: Request) {
  try {
    const uid = await requireUser(req);
    Body.parse(await req.json());
    const userRef = adminDb().doc(`users/${uid}`);
    if ((await userRef.get()).data()?.role === "admin") throw new HttpError(403, "the owner account cannot be deleted here");

    // Uploaded files: every path recorded under the student's own folder.
    const files = await userRef.collection("files").get();
    const paths = files.docs.map((d) => String(d.data().path ?? "")).filter((p) => p.startsWith(`users/${uid}/`));
    if (paths.length) {
      const { bucket } = await import("@/lib/server/storage");
      for (let i = 0; i < paths.length; i += 100) await bucket().remove(paths.slice(i, i + 100));
    }

    await adminDb().recursiveDelete(userRef);
    await adminAuth().deleteUser(uid);
    return Response.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
