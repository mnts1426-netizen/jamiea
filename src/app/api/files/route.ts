import { createHash } from "node:crypto";
import { z } from "zod";
import { adminDb, errorResponse, HttpError, requireStudent } from "@/lib/server/firebase-admin";
import { bucket, keyKind } from "@/lib/server/storage";

import { AggregateField } from "firebase-admin/firestore";
import { maxSize, UPLOAD_TYPES } from "@/lib/fileTypes";
import { limitsFor } from "@/lib/limits";

const Body = z.discriminatedUnion("action", [
  // Before uploading: a one-time link to put one file in the student's own folder.
  z.object({ action: z.literal("upload"), name: z.string().min(1).max(200), contentType: z.enum(UPLOAD_TYPES), size: z.number().int().positive() }),
  // To open a file: a link that works for one hour.
  z.object({ action: z.literal("open"), fileId: z.string().min(1) }),
  z.object({ action: z.literal("delete"), fileId: z.string().min(1) }),
]);

async function ownPath(uid: string, fileId: string): Promise<string> {
  const meta = (await adminDb().doc(`users/${uid}/files/${fileId}`).get()).data();
  if (!meta) throw new HttpError(404, "file not found");
  const path = String(meta.path);
  if (!path.startsWith(`users/${uid}/`)) throw new HttpError(403, "forbidden");
  return path;
}

export async function POST(req: Request) {
  try {
    const student = await requireStudent(req);
    const { uid } = student;
    const body = Body.parse(await req.json());

    if (body.action === "upload") {
      if (body.size > maxSize(body.contentType)) throw new HttpError(413, "file too big");
      // Each plan has its own storage space.
      const limitMB = limitsFor(student.plan, undefined, Date.now(), student.quota).storageMB;
      // Only copies still in the cloud count: originals kept on the student's device take no space here.
      const files = adminDb().collection(`users/${uid}/files`);
      // (A filtered sum would need a composite index; the device files are read one field each and added here.)
      const [all, local] = await Promise.all([
        files.aggregate({ bytes: AggregateField.sum("size") }).get(),
        files.where("device", "==", true).select("size").get(),
      ]);
      const onDevice = local.docs.reduce((n, d) => n + (Number(d.get("size")) || 0), 0);
      const used = Number(all.data().bytes ?? 0) - onDevice;
      if (Number(used) + body.size > limitMB * 1024 * 1024) throw new HttpError(429, "storage full", { reason: "storage", limit: limitMB });
      // Storage keys accept English letters, digits and a few marks only: an Arabic name is replaced, and the
      // file keeps its real name in the student's list (saved separately by the browser).
      const ext = /\.[A-Za-z0-9]{1,8}$/.exec(body.name)?.[0] ?? "";
      const base = body.name.slice(0, body.name.length - ext.length).replace(/[^A-Za-z0-9._-]+/g, "_").replace(/^_+|_+$/g, "").slice(-100);
      const safe = `${base || "file"}${ext}`;
      const path = `users/${uid}/${Date.now()}-${safe}`;
      const { data, error } = await bucket().createSignedUploadUrl(path);
      if (error || !data) {
        console.error("upload link failed:", error?.name, error?.message, keyKind());
        throw new HttpError(502, "storage unavailable");
      }
      // The daily clean-up removes the cloud copy after a couple of days (see /api/keepalive).
      await adminDb().doc(`expiring/${createHash("sha256").update(path).digest("hex")}`).set({ uid, path, at: Date.now() });
      return Response.json({ path, token: data.token });
    }

    // A web page or video source: open its address; deleting it removes its saved text.
    const meta = (await adminDb().doc(`users/${uid}/files/${body.fileId}`).get()).data();
    // A file whose cloud copy is gone: its original is on the student's device, only its text is here.
    if (meta?.device) {
      if (body.action === "open") return Response.json({ device: true });
      await adminDb().doc(`users/${uid}/fileText/${body.fileId}`).delete();
      return Response.json({ ok: true });
    }
    if ((typeof meta?.url === "string" && meta.url) || meta?.source) {
      if (body.action === "open") {
        if (meta?.url) return Response.json({ url: meta.url });
        // Pasted text has no address: the text itself is sent and shown in the browser.
        const text = (await adminDb().doc(`users/${uid}/fileText/${body.fileId}`).get()).data()?.text;
        return Response.json({ text: typeof text === "string" ? text : "" });
      }
      await adminDb().doc(`users/${uid}/fileText/${body.fileId}`).delete();
      return Response.json({ ok: true });
    }
    const path = await ownPath(uid, body.fileId);
    if (body.action === "open") {
      const { data, error } = await bucket().createSignedUrl(path, 3600);
      if (error || !data) throw new HttpError(404, "file missing in storage");
      return Response.json({ url: data.signedUrl });
    }

    await bucket().remove([path]);
    await Promise.all([
      adminDb().doc(`users/${uid}/fileText/${body.fileId}`).delete(),
      adminDb().doc(`expiring/${createHash("sha256").update(path).digest("hex")}`).delete(),
    ]);
    return Response.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
