import { z } from "zod";
import { errorResponse, HttpError, requireStudent } from "@/lib/server/firebase-admin";
import { generate, languageName, spend } from "@/lib/server/ai";

/* A lecture recording, sent in parts of a few minutes from the browser, back as text. */

const AUDIO = ["audio/webm", "audio/ogg", "audio/mp4", "audio/mpeg", "audio/wav", "audio/aac"];
const Body = z.object({
  // About 3.5 MB of base64 keeps each request under the host's body limit.
  data: z.string().min(1).max(3_600_000),
  type: z.string().max(60),
  locale: z.enum(["ar", "en"]).default("ar"),
  /** How long this part is, so it counts against the plan's audio minutes. */
  seconds: z.number().min(0).max(3600).optional(),
});

export async function POST(req: Request) {
  try {
    const student = await requireStudent(req);
    const body = Body.parse(await req.json());
    const mime = body.type.split(";")[0]!.trim();
    if (!AUDIO.includes(mime)) throw new HttpError(415, "unsupported audio type");
    // Without a length from the page, estimate it from the size (speech is about 4 KB a second).
    const seconds = body.seconds ?? (body.data.length * 0.75) / 4000;
    await spend(student, "transcribe", Math.max(0.1, seconds / 60));
    const text = await generate({
      system:
        "You transcribe university lectures. Write what the lecturer says, cleaned of filler words, in clear paragraphs. " +
        "Keep technical terms as spoken (English terms stay in English). Do not invent content you cannot hear.",
      parts: [{ inlineData: { mimeType: mime, data: body.data } }, { text: `Transcribe this part of the lecture. Use ${languageName(body.locale)} for any headings.` }],
      maxOutputTokens: 16000,
    });
    return Response.json({ text });
  } catch (e) {
    return errorResponse(e);
  }
}
