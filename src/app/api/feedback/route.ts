import { z } from "zod";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb, errorResponse, requireUser } from "@/lib/server/firebase-admin";
import { dailyLimit } from "@/lib/server/rate";

/* "بلّغ عن مشكلة": a student's report or idea, for the owner's inbox on the admin page. */

const Body = z.object({
  kind: z.enum(["bug", "idea", "other"]),
  message: z.string().trim().min(3).max(3000),
  page: z.string().max(300).default(""),
  ua: z.string().max(400).default(""),
});

export async function POST(req: Request) {
  try {
    const uid = await requireUser(req);
    const body = Body.parse(await req.json());
    // Plenty for real reports, but one account cannot flood the owner's inbox.
    await dailyLimit(`feedback:${uid}`, 20);
    const profile = (await adminDb().doc(`users/${uid}`).get()).data() ?? {};
    await adminDb().collection("feedback").add({
      ...body,
      uid,
      name: String(profile.name ?? ""),
      username: String(profile.username ?? profile.email ?? ""),
      status: "open",
      createdAt: FieldValue.serverTimestamp(),
    });
    return Response.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
