import { connection } from "next/server";
import { z } from "zod";
import { adminDb, errorResponse, requireStaff } from "@/lib/server/firebase-admin";

/* The owner's inbox: students' reports and ideas, the browser errors, and the announcements. */

const ms = (v: unknown) => (v as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;

export async function GET(req: Request) {
  await connection(); // per request, never prerendered
  try {
    await requireStaff(req);
    const [fb, er, an] = await Promise.all([
      adminDb().collection("feedback").orderBy("createdAt", "desc").limit(100).get(),
      adminDb().collection("errors").orderBy("lastAt", "desc").limit(100).get(),
      adminDb().collection("announcements").orderBy("createdAt", "desc").limit(20).get(),
    ]);
    return Response.json({
      feedback: fb.docs.map((d) => ({ id: d.id, ...d.data(), createdAt: ms(d.data().createdAt) })),
      errors: er.docs.map((d) => ({ id: d.id, ...d.data(), lastAt: ms(d.data().lastAt) })),
      announcements: an.docs.map((d) => ({ id: d.id, ...d.data(), createdAt: ms(d.data().createdAt) })),
    });
  } catch (e) {
    return errorResponse(e);
  }
}

const Action = z.object({ col: z.enum(["feedback", "errors"]), id: z.string().min(1).max(100), action: z.enum(["resolve", "delete"]) });

export async function POST(req: Request) {
  try {
    await requireStaff(req);
    const a = Action.parse(await req.json());
    const ref = adminDb().doc(`${a.col}/${a.id}`);
    if (a.action === "delete") await ref.delete();
    else await ref.update({ status: "done" });
    return Response.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
