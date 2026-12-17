import { z } from "zod";
import { FieldValue } from "firebase-admin/firestore";
import { MediaResolution } from "@google/genai";
import { adminDb, errorResponse, HttpError, requireStudent } from "@/lib/server/firebase-admin";
import { generate, spend } from "@/lib/server/ai";
import { fetchPage, youtubeUrl } from "@/lib/server/fetch-page";

/* Adds a web page or a YouTube video to a subject as a source. Its text is kept in Firestore
   (users/{uid}/fileText/{id}) and the subject gets a file entry with the address, so every tool that
   reads files (summary, quiz, flashcards, ask your sources) reads it like an uploaded file. A video is
   read by Gemini, 30 minutes at a time, into a faithful written account of what is said and shown. */

export const maxDuration = 120;

const SEGMENT_MIN = 30;
const Body = z.object({
  subjectId: z.string().min(1).max(100),
  url: z.string().min(8).max(2000),
  /** For a video: the minute to start from. */
  start: z.number().int().min(0).max(600).default(0),
  locale: z.enum(["ar", "en"]).default("ar"),
});

export async function POST(req: Request) {
  try {
    const student = await requireStudent(req);
    const { uid } = student;
    const body = Body.parse(await req.json());
    const db = adminDb();
    if (!(await db.doc(`users/${uid}/subjects/${body.subjectId}`).get()).exists) throw new HttpError(404, "subject not found");

    const video = youtubeUrl(body.url);
    let title: string;
    let text: string;
    let url: string;
    if (video) {
      await spend(student, "video");
      url = video;
      title = (await videoTitle(video)) ?? "YouTube";
      if (body.start) title += body.locale === "ar" ? ` (من الدقيقة ${body.start})` : ` (from minute ${body.start})`;
      text = await generate({
        system: [
          "You turn a lecture or educational video into study material a student can read instead of watching.",
          "Write, in the language the speaker uses, a faithful and complete account of this part of the video in order: everything that is explained, with its examples, numbers, definitions and steps. Do not shorten it into a summary.",
          "Describe what appears on slides, the board or the screen when it matters (equations in LaTeX, tables as Markdown tables).",
          "Put a time marker like [12:30] at the start of each new idea, counting from the start of the video.",
          "Use Markdown headings for the main parts. If the video is not educational or cannot be read, say so in one line.",
        ].join("\n"),
        parts: [
          { fileData: { fileUri: video, mimeType: "video/mp4" }, videoMetadata: { startOffset: `${body.start * 60}s`, endOffset: `${(body.start + SEGMENT_MIN) * 60}s` } },
          { text: "Write the study account of this part of the video." },
        ],
        config: { mediaResolution: MediaResolution.MEDIA_RESOLUTION_LOW },
        maxOutputTokens: 16000,
      }).catch((e: unknown) => {
        if (e instanceof HttpError) throw e;
        console.error("video read failed:", (e as Error).message);
        throw new HttpError(422, "video unreadable");
      });
    } else {
      await spend(student, "web");
      const page = await fetchPage(body.url);
      url = page.url;
      title = page.title;
      text = page.text;
    }

    const ref = db.collection(`users/${uid}/files`).doc();
    const bytes = Buffer.byteLength(text, "utf8");
    const batch = db.batch();
    batch.set(db.doc(`users/${uid}/fileText/${ref.id}`), { text, at: FieldValue.serverTimestamp() });
    batch.set(ref, {
      subjectId: body.subjectId,
      name: title.slice(0, 200),
      path: "",
      url,
      source: video ? "youtube" : "web",
      size: bytes,
      contentType: "text/plain",
      category: "explanation",
      createdAt: FieldValue.serverTimestamp(),
    });
    await batch.commit();
    return Response.json({ id: ref.id, name: title });
  } catch (e) {
    return errorResponse(e);
  }
}

/** The video's title from YouTube's public oEmbed address (a fixed host, never one the student typed). */
async function videoTitle(url: string): Promise<string | null> {
  try {
    const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    const j = (await res.json()) as { title?: unknown };
    return typeof j.title === "string" ? j.title.slice(0, 180) : null;
  } catch {
    return null;
  }
}
