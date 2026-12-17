import { createHash } from "node:crypto";
import { z } from "zod";
import { FieldValue } from "firebase-admin/firestore";
import { MediaResolution } from "@google/genai";
import { adminDb, errorResponse, HttpError, requireStudent } from "@/lib/server/firebase-admin";
import { countStat, generate, spend } from "@/lib/server/ai";
import { fetchPage, youtubeUrl } from "@/lib/server/fetch-page";

/* Adds a web page or a YouTube video to a subject as a source. Its text is kept in Firestore
   (users/{uid}/fileText/{id}) and the subject gets a file entry with the address, so every tool that
   reads files (summary, quiz, flashcards, ask your sources) reads it like an uploaded file. A video is
   read by Gemini, 30 minutes at a time, into a faithful written account of what is said and shown.
   Each part of a video is read once for the whole platform (sourceCache/{hash}): the next student who
   adds the same part gets the saved account at once, for 2 units instead of 20. A student can also paste
   a page's text by hand when the page cannot be read (it needs a sign-in, or draws its text with scripts). */

export const maxDuration = 120;

const SEGMENT_MIN = 30;
const Body = z.object({
  subjectId: z.string().min(1).max(100),
  url: z.string().max(2000).default(""),
  /** Text the student pasted by hand, with a title, instead of a link to read. */
  text: z.string().max(200_000).optional(),
  title: z.string().max(200).optional(),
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

    const pasted = body.text?.trim();
    const video = pasted ? null : youtubeUrl(body.url);
    let title: string;
    let text: string;
    let url: string;
    if (pasted) {
      if (pasted.length < 40) throw new HttpError(400, "no readable text");
      url = /^https?:\/\//i.test(body.url) ? body.url.slice(0, 2000) : "";
      title = body.title?.trim() || (body.locale === "ar" ? "نص ملصوق" : "Pasted text");
      text = pasted;
    } else if (video) {
      url = video;
      const key = createHash("sha256").update(`${video}|${body.start}`).digest("hex");
      const saved = (await db.doc(`sourceCache/${key}`).get()).data() as { text?: string; title?: string } | undefined;
      title = saved?.title ?? (await videoTitle(video)) ?? "YouTube";
      if (body.start) title += body.locale === "ar" ? ` (من الدقيقة ${body.start})` : ` (from minute ${body.start})`;
      if (saved?.text) {
        await spend(student, "videoSaved");
        countStat("aiCached");
        text = saved.text;
      } else {
      await spend(student, "video");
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
      // Only a real account is shared: a one-line "this cannot be read" answer is not kept.
      if (text.length > 400 && text.length < 900_000)
        void db.doc(`sourceCache/${key}`).set({ text, title: saved?.title ?? title.replace(/ \((من الدقيقة|from minute) \d+\)$/, ""), at: FieldValue.serverTimestamp() }).catch(() => {});
      }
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
      ...(video ? { start: body.start } : {}),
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
