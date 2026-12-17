import { z } from "zod";
import { errorResponse, readOwnFile, requireStudent, adminDb, HttpError } from "@/lib/server/firebase-admin";
import { pickPages } from "@/lib/server/pdfPages";
import { cachedAnswer, contentKey, filePart, generate, languageName, saveAnswer, spend } from "@/lib/server/ai";

const Body = z.object({
  fileId: z.string().min(1).optional(),
  text: z.string().max(100_000).optional(),
  level: z.enum(["short", "medium", "detailed"]).default("medium"),
  locale: z.enum(["ar", "en"]).default("ar"),
  /** Only these pages of a PDF, such as "1-20" or "5,7,9": a long book a chapter at a time. */
  pages: z.string().trim().max(60).optional(),
});

export const maxDuration = 300;

const LENGTH = {
  short: "a short summary: the 5 to 8 most important points only",
  medium: "a medium summary: the main ideas of each section, with key definitions and formulas",
  detailed: "a detailed study summary: every section, definitions, formulas, examples and what is likely to come in the exam",
};

export async function POST(req: Request) {
  try {
    const student = await requireStudent(req);
    const { uid } = student;
    const body = Body.parse(await req.json());
    if (!body.fileId && !body.text) throw new HttpError(400, "fileId or text required");

    // A summary already made for this file and level is returned without a new AI call.
    const fileRef = body.fileId ? adminDb().doc(`users/${uid}/files/${body.fileId}`) : null;
    const slot = `${body.locale}_${body.level}${body.pages ? `_p${body.pages.replace(/\s+/g, "")}` : ""}`;
    const cached = fileRef ? (await fileRef.get()).data()?.summaries?.[slot] : undefined;
    if (cached) return Response.json({ summary: cached });

    const file = body.fileId ? await readOwnFile(uid, body.fileId) : null;
    if (file && body.pages && file.contentType === "application/pdf") file.data = await pickPages(file.data, body.pages);
    // The same material (a shared slide deck, last year's notes) summarised for another student is reused.
    const key = file ? `sum_${contentKey(file.data)}_${body.locale}_${body.level}` : null;
    const shared = key ? await cachedAnswer(key) : undefined;
    if (shared) {
      if (fileRef) await fileRef.set({ summaries: { [slot]: shared } }, { merge: true });
      return Response.json({ summary: shared });
    }

    await spend(student, "summary");
    const material = file ? filePart(file.contentType, file.data) : { text: `<material>\n${body.text}\n</material>` };

    const summary = await generate({
      system:
        "You are a study assistant for university students. " +
        "You write clear, well organised study summaries in Markdown, with headings and bullet points. " +
        "Stay faithful to the material: do not add facts that are not in it.",
      parts: [material, { text: `Write ${LENGTH[body.level]} of this material, in ${languageName(body.locale)}.` }],
      maxOutputTokens: 32000,
    });
    if (key) saveAnswer(key, summary);
    if (fileRef) await fileRef.set({ summaries: { [slot]: summary } }, { merge: true });
    return Response.json({ summary });
  } catch (e) {
    return errorResponse(e);
  }
}
