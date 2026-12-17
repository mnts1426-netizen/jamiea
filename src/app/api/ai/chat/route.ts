import { z } from "zod";
import type { Part } from "@google/genai";
import { errorResponse, readOwnFile, requireStudent } from "@/lib/server/firebase-admin";
import { chatModel, filePart, generate, generateStream, languageName, spend } from "@/lib/server/ai";

const Body = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(8000) }))
    .min(1)
    .max(30),
  locale: z.enum(["ar", "en"]).default("ar"),
  subject: z.string().max(200).optional(),
  // Up to three of the student's own files: the answer then comes from them, with page numbers.
  fileIds: z.array(z.string().min(1)).max(3).default([]),
  // A photo with the last message, such as a problem to solve step by step (shrunk in the browser).
  image: z.object({ data: z.string().min(1).max(2_000_000), type: z.enum(["image/jpeg", "image/png", "image/webp"]) }).optional(),
  // A PDF or text file picked from the device for this chat only (not saved), kept under Vercel's 4.5 MB body limit.
  doc: z
    .object({ data: z.string().min(1).max(4_300_000), type: z.enum(["application/pdf", "text/plain"]), name: z.string().max(200) })
    .optional(),
  /** Send the answer as plain text while it is written, instead of one JSON reply at the end. */
  stream: z.boolean().default(false),
});

export const maxDuration = 300;

export async function POST(req: Request) {
  try {
    const student = await requireStudent(req);
    const { uid } = student;
    const body = Body.parse(await req.json());
    await spend(student, "chat");

    const files = await Promise.all(body.fileIds.map((id) => readOwnFile(uid, id)));
    const grounded = files.length > 0 || !!body.doc;
    const contents = body.messages.map((m) => ({
      role: m.role === "assistant" ? ("model" as const) : ("user" as const),
      parts: [{ text: m.content }] as Part[],
    }));
    const first = contents[0]!;
    if (grounded) {
      const names = [...files.map((f) => String(f.meta.name)), ...(body.doc ? [body.doc.name] : [])];
      first.parts = [
        ...files.map((f) => filePart(f.contentType, f.data)),
        ...(body.doc ? [{ inlineData: { mimeType: body.doc.type, data: body.doc.data } }] : []),
        { text: `The files above are: ${names.map((n, i) => `[${i + 1}] ${n}`).join(", ")}` },
        ...first.parts,
      ];
    }
    if (body.image) {
      const last = contents[contents.length - 1]!;
      last.parts = [{ inlineData: { mimeType: body.image.type, data: body.image.data } }, ...last.parts];
    }

    const request = {
      system:
        "You are a friendly study assistant for university and college students, mostly in Saudi Arabia. " +
        "Explain university material simply and correctly, step by step, with short examples. " +
        "When the student sends a photo of a problem, solve it step by step, showing every step and the final answer clearly. " +
        (grounded
          ? "Answer ONLY from the attached files. After each fact, cite where it came from as (file number, page), for example (1، ص 4). " +
            "If the files do not contain the answer, say so plainly instead of guessing. "
          : "") +
        `Answer in ${languageName(body.locale)} unless the student writes in another language. Use Markdown.` +
        (body.subject ? ` The student is currently studying: ${body.subject}.` : ""),
      parts: contents,
      // Answers from the student's files and photos need the main model; plain chat uses the plan's chat model.
      model: grounded || body.image ? undefined : chatModel(student.plan),
    };
    if (body.stream) {
      return new Response(await generateStream(request), {
        headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" },
      });
    }
    const reply = await generate(request);
    return Response.json({ reply });
  } catch (e) {
    return errorResponse(e);
  }
}
