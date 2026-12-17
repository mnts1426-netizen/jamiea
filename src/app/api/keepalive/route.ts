import { bucket, keyKind } from "@/lib/server/storage";
import { adminDb } from "@/lib/server/firebase-admin";

// Supabase's free plan pauses a project after a week with no activity.
// The hosting's scheduled job calls this every few days, so the project stays awake.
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
  const { error } = await bucket().list("", { limit: 1 });
  if (error) {
    // Shown in the hosting's logs, so a broken storage setting is easy to spot. The message never holds the key.
    console.error("storage check failed:", error.name, error.message, keyKind());
    return new Response(error.message, { status: 502 });
  }
  return Response.json({ ok: true, at: new Date().toISOString() });
}
