import { z } from "zod";
import { adminDb, errorResponse, readOwnFile, requireStudent } from "@/lib/server/firebase-admin";
import { filePart, generate, spendQuota } from "@/lib/server/ai";

const Body = z.object({ fileId: z.string().min(1) });
const Result = z.object({
  category: z.enum(["summary", "collection", "pastExam", "explanation", "notes", "other"]),
  // Words a student might search for, so search can find a file by what is inside it.
  keywords: z.array(z.string()).max(40).optional(),
});

export async function POST(req: Request) {
  try {
    const { uid, plan } = await requireStudent(req);
    const { fileId } = Body.parse(await req.json());
    await spendQuota(uid, plan);
    const file = await readOwnFile(uid, fileId);

    const text = await generate({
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
    const result = Result.safeParse(JSON.parse(text)).data;
    const category = result?.category ?? "other";
    const keywords = (result?.keywords ?? []).map((k) => k.trim()).filter(Boolean).slice(0, 30);
    await adminDb().doc(`users/${uid}/files/${fileId}`).update({ category, keywords });
    return Response.json({ category });
  } catch (e) {
    return errorResponse(e);
  }
}
