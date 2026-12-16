import { z } from "zod";
import { errorResponse, HttpError, requireStudent } from "@/lib/server/firebase-admin";
import { generate, languageName, spendQuota } from "@/lib/server/ai";

/* A lecture recording, sent in parts of a few minutes from the browser, back as text. */

const AUDIO = ["audio/webm", "audio/ogg", "audio/mp4", "audio/mpeg", "audio/wav", "audio/aac"];
const Body = z.object({
  // About 3.5 MB of base64 keeps each request under the host's body limit.
  data: z.string().min(1).max(3_600_000),
  type: z.string().max(60),
  locale: z.enum(["ar", "en"]).default("ar"),
});

export async function POST(req: Request) {
  try {
    const { uid, plan, createdAt } = await requireStudent(req);
    const body = Body.parse(await req.json());
    const mime = body.type.split(";")[0]!.trim();
    if (!AUDIO.includes(mime)) throw new HttpError(415, "unsupported audio type");
    await spendQuota(uid, plan, createdAt);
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
