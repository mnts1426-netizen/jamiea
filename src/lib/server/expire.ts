import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "./firebase-admin";
import { bucket, downloadFile } from "./storage";
import { officeText } from "./office";
import { isAudio } from "@/lib/fileTypes";

/* The free storage holds 1 GB for the whole platform, so an uploaded file stays in the cloud only for a
   couple of days: long enough to sort it, read its text and transcribe a recording. Then the cloud copy is
   removed; the study tools read the saved text (users/{uid}/fileText/{id}) and the original stays on the
   device it was uploaded from. Each upload is queued in expiring/{hash of path} by /api/files.
   Files with no text to keep (pictures, scanned PDFs) stay in the cloud. Plans named in
   KEEP_CLOUD_PLANS (for example "basic,premium", once storage is paid for) keep every file in the cloud. */

const KEEP_MS = 2 * 24 * 60 * 60 * 1000;
/** A recording nobody has transcribed yet waits up to two weeks before its cloud copy goes. */
const AUDIO_WAIT_MS = 14 * 24 * 60 * 60 * 1000;
const MAX_TEXT = 900_000;

export async function expireCloudCopies(limit = 80): Promise<{ moved: number; kept: number }> {
  // Off until the owner chooses this (EXPIRE_CLOUD_COPIES=on in the hosting's settings): removed copies cannot come back.
  if (process.env.EXPIRE_CLOUD_COPIES !== "on") return { moved: 0, kept: 0 };
  const db = adminDb();
  const now = Date.now();
  const keepPlans = (process.env.KEEP_CLOUD_PLANS ?? "").split(",").map((p) => p.trim()).filter(Boolean);
  const due = await db.collection("expiring").where("at", "<", now - KEEP_MS).limit(limit).get();
  let moved = 0;
  let kept = 0;
  for (const q of due.docs) {
    try {
      const { uid, path, first } = q.data() as { uid: string; path: string; first?: number };
      if (!uid || !path?.startsWith(`users/${uid}/`)) {
        await q.ref.delete();
        continue;
      }
      const found = await db.collection(`users/${uid}/files`).where("path", "==", path).limit(1).get();
      // The file was deleted, or its upload never finished: only the stray cloud copy is left.
      if (found.empty) {
        await bucket().remove([path]);
        await q.ref.delete();
        continue;
      }
      const file = found.docs[0]!;
      const meta = file.data();
      const plan = String((await db.doc(`users/${uid}`).get()).data()?.plan ?? "free");
      if (keepPlans.includes(plan)) {
        await q.ref.delete();
        kept++;
        continue;
      }
      const contentType = String(meta.contentType ?? "");
      if (isAudio(contentType)) {
        // Wait while the recording has not been transcribed, up to two weeks from upload.
        if (!meta.gemini && now - (first ?? q.data().at) < AUDIO_WAIT_MS) {
          await q.ref.update({ at: now, first: first ?? q.data().at });
          continue;
        }
      } else {
        const textRef = db.doc(`users/${uid}/fileText/${file.id}`);
        let text = (await textRef.get()).data()?.text as string | undefined;
        if (!text || text.length < 200) {
          if (contentType.startsWith("text/") || contentType.includes("officedocument")) {
            const buf = await downloadFile(path);
            text = (contentType.startsWith("text/") ? buf.toString("utf8") : await officeText(contentType, buf)) ?? undefined;
            if (text && text.trim().length > 20) await textRef.set({ text: text.slice(0, MAX_TEXT), from: "server", at: FieldValue.serverTimestamp() });
            else text = undefined;
          } else text = undefined;
        }
        // Pictures and scanned PDFs have no text to keep: the AI needs the file itself, so it stays.
        if (!text) {
          await q.ref.delete();
          kept++;
          continue;
        }
      }
      await file.ref.update({ path: "", device: true, gemini: FieldValue.delete() });
      await bucket().remove([path]);
      await q.ref.delete();
      moved++;
    } catch (e) {
      console.error("expire failed:", (e as Error).message);
    }
  }
  return { moved, kept };
}
