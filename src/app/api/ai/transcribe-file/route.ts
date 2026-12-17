import { z } from "zod";
import { adminDb, errorResponse, HttpError, requireStudent } from "@/lib/server/firebase-admin";
import { gemini, generate, languageName, spend } from "@/lib/server/ai";
import { downloadFile } from "@/lib/server/storage";
import { isAudio } from "@/lib/fileTypes";

/* An uploaded lecture recording of any length, as text. The page asks for one part at a time
   (15 minutes each), so no request runs long. The recording is sent to Gemini's file store once and
   reused for every part for a day (Gemini keeps it 48 hours). */

export const maxDuration = 300;

const PART_SECONDS = 15 * 60;
const Body = z.object({
  fileId: z.string().min(1).max(100),
  part: z.number().int().min(0).max(60),
  locale: z.enum(["ar", "en"]).default("ar"),
});
const clock = (s: number) => `${String(Math.floor(s / 3600)).padStart(2, "0")}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** The recording in Gemini's file store, uploading it the first time. */
async function geminiFile(uid: string, fileId: string, meta: Record<string, unknown>): Promise<{ uri: string; mimeType: string }> {
  const mimeType = String(meta.contentType);
  const saved = meta.gemini as { uri?: string; until?: number } | undefined;
  if (saved?.uri && Number(saved.until) > Date.now()) return { uri: saved.uri, mimeType };

  const path = String(meta.path ?? "");
  if (!path.startsWith(`users/${uid}/`)) throw new HttpError(403, "forbidden");
  const bytes = await downloadFile(path);
  let file = await gemini().files.upload({ file: new Blob([new Uint8Array(bytes)], { type: mimeType }), config: { mimeType } });
  for (let i = 0; i < 30 && file.state === "PROCESSING" && file.name; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    file = await gemini().files.get({ name: file.name });
  }
  if (file.state !== "ACTIVE" || !file.uri) throw new HttpError(502, "audio not ready");
  await adminDb().doc(`users/${uid}/files/${fileId}`).update({ gemini: { uri: file.uri, name: file.name ?? "", until: Date.now() + 24 * 3600 * 1000 } });
  return { uri: file.uri, mimeType };
}

export async function POST(req: Request) {
  try {
    const student = await requireStudent(req);
    const body = Body.parse(await req.json());
    const meta = (await adminDb().doc(`users/${student.uid}/files/${body.fileId}`).get()).data();
    if (!meta) throw new HttpError(404, "file not found");
    if (!isAudio(String(meta.contentType))) throw new HttpError(415, "not a recording");
    if (meta.device) throw new HttpError(410, "original on device");

    // Without a known length (an older browser), assume one part and let the model say when it ends.
    const duration = Number(meta.duration) > 0 ? Number(meta.duration) : PART_SECONDS;
    const parts = Math.max(1, Math.ceil(duration / PART_SECONDS));
    if (body.part >= parts) throw new HttpError(400, "no such part");
    const start = body.part * PART_SECONDS;
    const end = Math.min(duration, start + PART_SECONDS);

    await spend(student, "transcribe", Math.max(0.1, (end - start) / 60));
    const file = await geminiFile(student.uid, body.fileId, meta);
    const text = await generate({
      system:
        "You transcribe university lectures. Write what the speaker says, cleaned of filler words, in clear paragraphs. " +
        "Keep technical terms as spoken (English terms stay in English). Do not invent content you cannot hear. " +
        "If the requested stretch has no speech, answer with an empty line.",
      parts: [
        { fileData: { fileUri: file.uri, mimeType: file.mimeType } },
        { text: `Transcribe only the stretch of this recording from ${clock(start)} to ${clock(end)}. Use ${languageName(body.locale)} for any headings.` },
      ],
      maxOutputTokens: 32000,
    }).catch((e) => {
      if (e instanceof HttpError && e.status === 502) return ""; // a silent stretch
      throw e;
    });
    return Response.json({ text, part: body.part, parts });
  } catch (e) {
    return errorResponse(e);
  }
}
