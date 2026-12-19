import { createHash } from "node:crypto";
import { z } from "zod";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb, errorResponse, requireUser } from "@/lib/server/firebase-admin";
import { dailyLimit } from "@/lib/server/rate";

/* Free error monitoring: errors from students' browsers, grouped by message and page per day,
   so the same error from many students is one row with a count. The owner reads them on the admin page. */

const Body = z.object({
  message: z.string().max(500),
  stack: z.string().max(3000).default(""),
  page: z.string().max(300).default(""),
  ua: z.string().max(400).default(""),
});

export async function POST(req: Request) {
  try {
    const uid = await requireUser(req);
    const body = Body.parse(await req.json());
    await dailyLimit(`errors:${uid}`, 50);
    const day = new Date().toISOString().slice(0, 10);
    const page = body.page.replace(/\/[A-Za-z0-9_-]{15,}/g, "/:id");
    const id = createHash("sha1").update(`${day}|${page}|${body.message}`).digest("hex").slice(0, 24);
    await adminDb().doc(`errors/${id}`).set(
      {
        day, page, message: body.message, stack: body.stack, ua: body.ua, lastUid: uid,
        count: FieldValue.increment(1), lastAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );
    return Response.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
