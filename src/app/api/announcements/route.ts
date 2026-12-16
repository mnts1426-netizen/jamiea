import { connection } from "next/server";
import { adminDb, errorResponse, requireUser } from "@/lib/server/firebase-admin";

/* The owner's announcements, newest first, for the banner every student sees once. */
export async function GET(req: Request) {
  await connection(); // per request, never prerendered
  try {
    await requireUser(req);
    const snap = await adminDb().collection("announcements").orderBy("createdAt", "desc").limit(5).get();
    const items = snap.docs.map((d) => {
      const a = d.data();
      return { id: d.id, title: String(a.title ?? ""), body: String(a.body ?? ""), level: String(a.level ?? "info"), at: a.createdAt?.toMillis?.() ?? 0 };
    });
    return Response.json({ items }, { headers: { "Cache-Control": "private, max-age=60" } });
  } catch (e) {
    return errorResponse(e);
  }
}
