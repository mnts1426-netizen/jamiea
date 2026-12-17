import { z } from "zod";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb, errorResponse, HttpError, readOwnFile, requireStudent } from "@/lib/server/firebase-admin";
import { filePart, generate, languageName, spend } from "@/lib/server/ai";
import { pickPages } from "@/lib/server/pdfPages";

const Body = z.object({
  fileId: z.string().min(1),
  count: z.number().int().min(3).max(20).default(10),
  locale: z.enum(["ar", "en"]).default("ar"),
  pages: z.string().trim().max(60).optional(),
});

export const maxDuration = 300;

const QuizSchema = z.object({
  title: z.string(),
  questions: z.array(
    z.object({
      type: z.enum(["mcq", "tf"]),
      question: z.string(),
      options: z.array(z.string()),
      answer: z.number().int(),
      explanation: z.string(),
    }),
  ),
});

export async function POST(req: Request) {
  try {
    const student = await requireStudent(req);
    const { uid } = student;
    const body = Body.parse(await req.json());
    await spend(student, "quiz");
    const file = await readOwnFile(uid, body.fileId);
    if (body.pages && file.contentType === "application/pdf") file.data = await pickPages(file.data, body.pages);

    const text = await generate({
      system:
        "You write exam practice quizzes for university students, based only on the material given. " +
        "Mix multiple-choice questions (4 options) and true/false questions (options exactly [true word, false word]). " +
        "`answer` is the 0-based index of the correct option. Each explanation says briefly why the answer is right.",
      parts: [
        filePart(file.contentType, file.data),
        { text: `Write ${body.count} questions in ${languageName(body.locale)}, with a short title.` },
      ],
      json: z.toJSONSchema(QuizSchema),
    });
    const parsed = QuizSchema.safeParse(JSON.parse(text));
    if (!parsed.success) throw new HttpError(502, "quiz could not be read");
    const quiz = parsed.data;
    const questions = quiz.questions.filter((q) => q.answer >= 0 && q.answer < q.options.length);

    const ref = await adminDb()
      .collection(`users/${uid}/quizzes`)
      .add({
        fileId: body.fileId,
        subjectId: String(file.meta.subjectId ?? ""),
        title: quiz.title,
        questions,
        createdAt: FieldValue.serverTimestamp(),
      });
    return Response.json({ id: ref.id, title: quiz.title, questions });
  } catch (e) {
    return errorResponse(e);
  }
}
