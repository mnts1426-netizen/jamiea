import { z } from "zod";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb, errorResponse, HttpError, isOwnPath, requireStudent } from "@/lib/server/firebase-admin";
import { bucket } from "@/lib/server/storage";
import { COMMUNITY_OPEN } from "@/lib/community";

/* The shared course library: a student shares one of their own files under a course code,
   and any student can open it. Entries are written by the server only, so a shared entry
   always points at a real file of the student who shared it. */

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("share"), fileId: z.string().min(1), course: z.string().min(2).max(40), courseName: z.string().max(120).default("") }),
  z.object({ action: z.literal("open"), id: z.string().min(1) }),
  z.object({ action: z.literal("remove"), id: z.string().min(1) }),
]);

/** "cs 101", "CS-101" and "cs101" are the same course. */
const normalize = (code: string) => code.toUpperCase().replace(/[\s_-]+/g, "");

export async function POST(req: Request) {
  try {
    const { uid } = await requireStudent(req);
    const body = Body.parse(await req.json());
    const db = adminDb();

    if (body.action === "share") {
      if (!COMMUNITY_OPEN) throw new HttpError(403, "the course library is paused");
      const file = (await db.doc(`users/${uid}/files/${body.fileId}`).get()).data();
      if (!file) throw new HttpError(404, "file not found");
      const profile = (await db.doc(`users/${uid}`).get()).data();
      const existing = await db.collection("library").where("ownerUid", "==", uid).where("fileId", "==", body.fileId).limit(1).get();
      if (!existing.empty) return Response.json({ id: existing.docs[0]!.id });
      const ref = await db.collection("library").add({
        ownerUid: uid,
        ownerName: String(profile?.name ?? ""),
        fileId: body.fileId,
        name: String(file.name),
        contentType: String(file.contentType),
        size: Number(file.size ?? 0),
        category: String(file.category ?? "other"),
        course: normalize(body.course),
        courseName: body.courseName.trim(),
        createdAt: FieldValue.serverTimestamp(),
      });
      return Response.json({ id: ref.id });
    }

    const entryRef = db.doc(`library/${body.id}`);
    const entry = (await entryRef.get()).data();
    if (!entry) throw new HttpError(404, "not found");

    if (body.action === "remove") {
      const me = (await db.doc(`users/${uid}`).get()).data();
      if (entry.ownerUid !== uid && me?.role !== "admin") throw new HttpError(403, "forbidden");
      await entryRef.delete();
      return Response.json({ ok: true });
    }

    const file = (await db.doc(`users/${entry.ownerUid}/files/${entry.fileId}`).get()).data();
    const path = String(file?.path ?? "");
    if (!file || !isOwnPath(entry.ownerUid, path)) {
      await entryRef.delete(); // the owner deleted the file: drop the stale entry
      throw new HttpError(404, "file removed");
    }
    const { data, error } = await bucket().createSignedUrl(path, 3600);
    if (error || !data) throw new HttpError(404, "file missing in storage");
    return Response.json({ url: data.signedUrl });
  } catch (e) {
    return errorResponse(e);
  }
}
