import { z } from "zod";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb, errorResponse, requireAdmin } from "@/lib/server/firebase-admin";

/* The owner posts or removes an announcement that shows as a banner for every student. */

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("create"), title: z.string().trim().min(2).max(120), body: z.string().trim().max(1000).default(""), level: z.enum(["info", "success", "warning"]).default("info") }),
  z.object({ action: z.literal("delete"), id: z.string().min(1).max(100) }),
]);

export async function POST(req: Request) {
  try {
    await requireAdmin(req);
    const body = Body.parse(await req.json());
    if (body.action === "create") {
      const ref = await adminDb().collection("announcements").add({ title: body.title, body: body.body, level: body.level, createdAt: FieldValue.serverTimestamp() });
      return Response.json({ id: ref.id });
    }
    await adminDb().doc(`announcements/${body.id}`).delete();
    return Response.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
