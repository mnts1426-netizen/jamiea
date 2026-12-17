import { z } from "zod";
import { adminDb, errorResponse, readOwnFile, requireStudent } from "@/lib/server/firebase-admin";
import { cachedAnswer, contentKey, filePart, generate, saveAnswer, spend } from "@/lib/server/ai";

const Body = z.object({ fileId: z.string().min(1) });
const Result = z.object({
  category: z.enum(["summary", "collection", "pastExam", "explanation", "notes", "other"]),
  // Words a student might search for, so search can find a file by what is inside it.
  keywords: z.array(z.string()).max(40).optional(),
});

export async function POST(req: Request) {
  try {
    const student = await requireStudent(req);
    const { uid } = student;
    const { fileId } = Body.parse(await req.json());
    const file = await readOwnFile(uid, fileId);
    // The same file uploaded by another student was already sorted: reuse that, with no new AI request.
    const key = `cls_${contentKey(file.data)}`;
    const shared = await cachedAnswer(key);
    if (!shared) await spend(student, "classify");

    const text = shared ?? await generate({
      system:
        "Classify a university study file by what it is. summary: a summary of lecture content. " +
        "collection: a compiled set of questions or material gathered by students (تجميعات). " +
        "pastExam: a previous exam paper. explanation: lecture slides or an explanation of the material. " +
        "notes: personal notes. other: anything else. " +
        "Also list up to 30 keywords: the main topics, terms and names inside the file, in the language they are written in.",
      parts: [filePart(file.contentType, file.data), { text: "Classify this file." }],
      json: z.toJSONSchema(Result),
      maxOutputTokens: 2000,
    });
    if (!shared) saveAnswer(key, text);
    const result = Result.safeParse(JSON.parse(text)).data;
    const category = result?.category ?? "other";
    const keywords = (result?.keywords ?? []).map((k) => k.trim()).filter(Boolean).slice(0, 30);
    await adminDb().doc(`users/${uid}/files/${fileId}`).update({ category, keywords });
    return Response.json({ category });
  } catch (e) {
    return errorResponse(e);
  }
}
