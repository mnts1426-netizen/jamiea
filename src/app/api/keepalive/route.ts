import { bucket, keyKind } from "@/lib/server/storage";
import { adminDb } from "@/lib/server/firebase-admin";
import { expireCloudCopies } from "@/lib/server/expire";

export const maxDuration = 300;

// Supabase's free plan pauses a project after a week with no activity.
// The hosting's scheduled job calls this every day, so the project stays awake.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("unauthorized", { status: 401 });
  }
  // Live challenges that have ended are deleted, with their players and answers.
  try {
    const db = adminDb();
    const old = await db.collection("rooms").where("expiresAt", "<", Date.now()).limit(200).get();
    await Promise.all(old.docs.map(async (d) => {
      await db.recursiveDelete(d.ref);
      await db.doc(`roomKeys/${d.id}`).delete();
    }));
  } catch (e) {
    console.error("room cleanup failed:", e);
  }
  // Cloud copies older than a couple of days are removed once their text is saved (see expire.ts).
  let files = { moved: 0, kept: 0 };
  try {
    files = await expireCloudCopies();
  } catch (e) {
    console.error("file clean-up failed:", e);
  }
  const { error } = await bucket().list("", { limit: 1 });
  if (error) {
    // Shown in the hosting's logs, so a broken storage setting is easy to spot. The message never holds the key.
    console.error("storage check failed:", error.name, error.message, keyKind());
    return new Response(error.message, { status: 502 });
  }
  return Response.json({ ok: true, files, at: new Date().toISOString() });
}
