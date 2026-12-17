import { connection } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb, errorResponse, HttpError } from "@/lib/server/firebase-admin";

/* A shared quiz, for anyone with its link: its title and questions only. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  await connection();
  try {
    const { id } = await ctx.params;
    if (!/^[A-Za-z0-9_-]{8,40}$/.test(id)) throw new HttpError(404, "not found");
    const ref = adminDb().doc(`shared/${id}`);
    const data = (await ref.get()).data();
    if (!data) throw new HttpError(404, "not found");
    void ref.update({ views: FieldValue.increment(1) }).catch(() => undefined);
    return Response.json({ kind: data.kind, title: data.title, questions: data.questions });
  } catch (e) {
    return errorResponse(e);
  }
}
