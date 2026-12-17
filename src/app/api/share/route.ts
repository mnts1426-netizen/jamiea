import { randomBytes } from "node:crypto";
import { z } from "zod";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb, errorResponse, HttpError, requireStudent } from "@/lib/server/firebase-admin";

/* Sharing by link: a copy of a quiz's questions, or of a subject's flashcards, goes to shared/{id},
   which anyone with the link can open without an account. The copy carries no name or other detail
   of the student who shared it. */

const Body = z.union([
  z.object({ quizId: z.string().min(1).max(100) }),
  z.object({ kind: z.literal("cards"), subjectId: z.string().min(1).max(100) }),
]);

const clip = (v: unknown, n: number) => String(v ?? "").slice(0, n);

export async function POST(req: Request) {
  try {
    const { uid } = await requireStudent(req);
    const body = Body.parse(await req.json());
    const db = adminDb();

    if ("quizId" in body) {
      const ref = db.doc(`users/${uid}/quizzes/${body.quizId}`);
      const quiz = (await ref.get()).data();
      if (!quiz) throw new HttpError(404, "quiz not found");
      // Sharing the same quiz again gives the same link.
      if (typeof quiz.shareId === "string" && (await db.doc(`shared/${quiz.shareId}`).get()).exists) return Response.json({ id: quiz.shareId });
      const id = randomBytes(9).toString("base64url");
      await db.doc(`shared/${id}`).set({
        kind: "quiz",
        title: clip(quiz.title, 200),
        questions: Array.isArray(quiz.questions) ? quiz.questions.slice(0, 60) : [],
        owner: uid,
        views: 0,
        createdAt: FieldValue.serverTimestamp(),
      });
      await ref.update({ shareId: id });
      return Response.json({ id });
    }

    const subjectRef = db.doc(`users/${uid}/subjects/${body.subjectId}`);
    const subject = (await subjectRef.get()).data();
    if (!subject) throw new HttpError(404, "subject not found");
    const snap = await db.collection(`users/${uid}/cards`).where("subjectId", "==", body.subjectId).limit(300).get();
    const cards = snap.docs
      .map((d) => d.data())
      .filter((c) => c.front && c.back)
      .map((c) => ({ front: clip(c.front, 600), back: clip(c.back, 1200) }));
    if (!cards.length) throw new HttpError(400, "no cards");
    // The same subject keeps one link, and sharing again brings its copy up to date with the cards it has now.
    const known = typeof subject.cardsShareId === "string" ? subject.cardsShareId : "";
    const id = known && (await db.doc(`shared/${known}`).get()).exists ? known : randomBytes(9).toString("base64url");
    await db.doc(`shared/${id}`).set(
      { kind: "cards", title: clip(subject.name, 200), cards, owner: uid, updatedAt: FieldValue.serverTimestamp(), ...(id === known ? {} : { views: 0, createdAt: FieldValue.serverTimestamp() }) },
      { merge: true },
    );
    if (id !== known) await subjectRef.update({ cardsShareId: id });
    return Response.json({ id });
  } catch (e) {
    return errorResponse(e);
  }
}
