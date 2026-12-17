import { randomBytes } from "node:crypto";
import { z } from "zod";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb, errorResponse, HttpError, requireStudent } from "@/lib/server/firebase-admin";

/* Sharing a quiz by link: a copy of its questions goes to shared/{id}, which anyone with the link can
   take without an account. The copy carries no name or other detail of the student who shared it. */

const Body = z.object({ quizId: z.string().min(1).max(100) });

export async function POST(req: Request) {
  try {
    const { uid } = await requireStudent(req);
    const { quizId } = Body.parse(await req.json());
    const ref = adminDb().doc(`users/${uid}/quizzes/${quizId}`);
    const quiz = (await ref.get()).data();
    if (!quiz) throw new HttpError(404, "quiz not found");
    // Sharing the same quiz again gives the same link.
    if (typeof quiz.shareId === "string" && (await adminDb().doc(`shared/${quiz.shareId}`).get()).exists) return Response.json({ id: quiz.shareId });
    const id = randomBytes(9).toString("base64url");
    await adminDb().doc(`shared/${id}`).set({
      kind: "quiz",
      title: String(quiz.title ?? "").slice(0, 200),
      questions: Array.isArray(quiz.questions) ? quiz.questions.slice(0, 60) : [],
      owner: uid,
      views: 0,
      createdAt: FieldValue.serverTimestamp(),
    });
    await ref.update({ shareId: id });
    return Response.json({ id });
  } catch (e) {
    return errorResponse(e);
  }
}
