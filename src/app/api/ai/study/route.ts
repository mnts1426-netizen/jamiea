import { z } from "zod";
import { FieldValue } from "firebase-admin/firestore";
import type { Part } from "@google/genai";
import { adminDb, errorResponse, HttpError, readOwnFile, requireStudent } from "@/lib/server/firebase-admin";
import { filePart, generate, languageName, spend } from "@/lib/server/ai";

/* One route for the study tools built from a student's own files:
   flashcards, a mind map, a study guide, a timed mock exam, and the weak-topics report. */

const Body = z.object({
  mode: z.enum(["flashcards", "mindmap", "guide", "mock", "weakness", "translate", "cheatsheet", "podcast", "slides", "infographic"]),
  fileIds: z.array(z.string().min(1)).max(3).default([]),
  // Or the student's own note text instead of files.
  text: z.string().min(20).max(60_000).optional(),
  subjectId: z.string().max(100).optional(),
  count: z.number().int().min(5).max(40).default(15),
  locale: z.enum(["ar", "en"]).default("ar"),
});

const Cards = z.object({ cards: z.array(z.object({ front: z.string(), back: z.string() })) });
type MapNode = { title: string; children?: MapNode[] };
const Node: z.ZodType<MapNode> = z.lazy(() => z.object({ title: z.string(), children: z.array(Node).optional() }));
const MindMap = z.object({ title: z.string(), children: z.array(Node) });
const Mock = z.object({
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

const Slides = z.object({ title: z.string(), slides: z.array(z.object({ title: z.string(), bullets: z.array(z.string()), note: z.string().optional() })) });
const Infographic = z.object({
  title: z.string(),
  subtitle: z.string(),
  stats: z.array(z.object({ value: z.string(), label: z.string() })),
  sections: z.array(z.object({ heading: z.string(), points: z.array(z.string()) })),
  takeaway: z.string(),
});

const Talk = z.object({ title: z.string(), lines: z.array(z.object({ speaker: z.enum(["host", "guest"]), text: z.string() })) });

const SYSTEM =
  "You are a study assistant for university students. " +
  "Use only the material given: do not add facts that are not in it.";

export const maxDuration = 300;

export async function POST(req: Request) {
  try {
    const student = await requireStudent(req);
    const { uid } = student;
    const body = Body.parse(await req.json());
    const lang = languageName(body.locale);

    if (body.mode === "weakness") {
      if (!body.subjectId) throw new HttpError(400, "subjectId required");
      const snap = await adminDb().collection(`users/${uid}/attempts`).where("subjectId", "==", body.subjectId).limit(30).get();
      const wrong = snap.docs.flatMap((d) => (d.data().wrong as string[] | undefined) ?? []).slice(-120);
      if (!wrong.length) return Response.json({ report: "" });
      await spend(student, "study");
      const report = await generate({
        system: SYSTEM,
        parts: [
          { text: `<wrong_answers>\n${wrong.map((w) => `- ${w}`).join("\n")}\n</wrong_answers>` },
          {
            text:
              `These are questions the student answered wrong in practice quizzes. In ${lang} and in Markdown: ` +
              "group them into 3 to 6 weak topics (most important first), say briefly why each matters, " +
              "and give a short, concrete plan to fix each one.",
          },
        ],
        maxOutputTokens: 8000,
      });
      return Response.json({ report });
    }

    if (!body.fileIds.length && !body.text) throw new HttpError(400, "fileIds or text required");
    if (body.text && body.mode === "mock") throw new HttpError(400, "mock exams use files");
    await spend(student, "study");
    const files = await Promise.all(body.fileIds.map((id) => readOwnFile(uid, id)));
    const parts: Part[] = body.text ? [{ text: `<material>\n${body.text}\n</material>` }] : files.map((f) => filePart(f.contentType, f.data));

    if (body.mode === "flashcards") {
      const text = await generate({
        system: SYSTEM,
        parts: [
          ...parts,
          {
            text:
              `Write ${body.count} flashcards in ${lang} for the most important ideas, definitions and formulas. ` +
              "front: a short question or term. back: a short, exact answer (one to three lines).",
          },
        ],
        json: z.toJSONSchema(Cards),
      });
      const cards = Cards.safeParse(JSON.parse(text)).data?.cards ?? [];
      return Response.json({ cards: cards.filter((c) => c.front.trim() && c.back.trim()) });
    }

    if (body.mode === "mindmap") {
      const text = await generate({
        system: SYSTEM,
        parts: [
          ...parts,
          {
            text:
              `Make a mind map of this material in ${lang}: a root title, 3 to 7 main branches, ` +
              "each with 2 to 6 short sub-points, and at most one more level. Keep every title under 8 words.",
          },
        ],
        json: z.toJSONSchema(MindMap),
      });
      const map = MindMap.safeParse(JSON.parse(text));
      if (!map.success) throw new HttpError(502, "mind map could not be read");
      return Response.json({ map: map.data });
    }

    if (body.mode === "translate") {
      // English material is common: give the student the same content in Arabic, keeping the English terms beside it.
      const text = await generate({
        system: SYSTEM,
        parts: [
          ...parts,
          {
            text:
              "Translate this material into clear Modern Standard Arabic, in Markdown, keeping its structure (headings, lists, tables). " +
              "After each technical term, keep the English term in brackets, e.g. التباين (Variance). Keep formulas and code unchanged. " +
              "If it is long, translate everything faithfully; do not summarise.",
          },
        ],
        maxOutputTokens: 60000,
      });
      return Response.json({ guide: text });
    }

    if (body.mode === "cheatsheet") {
      const text = await generate({
        system: SYSTEM,
        parts: [
          ...parts,
          {
            text:
              `Make a one-page revision cheat sheet in ${lang}, in compact Markdown: the key formulas, definitions, rules and ` +
              "typical traps, grouped under short headings, with no long sentences. It should fit on one printed page.",
          },
        ],
        maxOutputTokens: 8000,
      });
      return Response.json({ guide: text });
    }

    if (body.mode === "podcast") {
      // An "audio overview": a short talk between two voices, read aloud in the browser.
      const text = await generate({
        system: SYSTEM,
        parts: [
          ...parts,
          {
            text:
              `Write a lively 5 to 7 minute talk in ${lang} between a host and a guest who explain this material to a student. ` +
              "The host asks the questions a student would ask; the guest explains with simple examples. " +
              "Cover the most important ideas in order, point out common mistakes, and end with a short recap. " +
              "Each line is one or two spoken sentences, with no Markdown, symbols or stage directions. " +
              (body.locale === "ar" ? "Use clear, easy Modern Standard Arabic, keeping English technical terms where they are usual. " : "") +
              "Give it a short title.",
          },
        ],
        json: z.toJSONSchema(Talk),
        maxOutputTokens: 12000,
      });
      const talk = Talk.safeParse(JSON.parse(text));
      if (!talk.success) throw new HttpError(502, "talk could not be read");
      return Response.json({ talk: { title: talk.data.title, lines: talk.data.lines.filter((l) => l.text.trim()) } });
    }

    if (body.mode === "slides") {
      const text = await generate({
        system: SYSTEM,
        parts: [
          ...parts,
          {
            text:
              `Make a slide deck in ${lang} that teaches this material in order: a short deck title, then 8 to 14 slides. ` +
              "Each slide: a title under 8 words, 2 to 5 short bullets (under 15 words each, formulas in LaTeX), and an optional one-sentence speaker note. " +
              "Start with an overview slide and end with a summary slide.",
          },
        ],
        json: z.toJSONSchema(Slides),
        maxOutputTokens: 12000,
      });
      const deck = Slides.safeParse(JSON.parse(text));
      if (!deck.success || !deck.data.slides.length) throw new HttpError(502, "slides could not be read");
      return Response.json({ deck: deck.data });
    }

    if (body.mode === "infographic") {
      const text = await generate({
        system: SYSTEM,
        parts: [
          ...parts,
          {
            text:
              `Make a one-screen infographic of this material in ${lang}: a title, a one-line subtitle, ` +
              "0 to 4 striking numbers or facts that are really in the material (value: the number or a 1-3 word fact; label: what it means, under 8 words), " +
              "3 to 6 sections each with a heading under 5 words and 2 to 4 points under 12 words, and one takeaway sentence. Do not invent numbers.",
          },
        ],
        json: z.toJSONSchema(Infographic),
        maxOutputTokens: 6000,
      });
      const info = Infographic.safeParse(JSON.parse(text));
      if (!info.success) throw new HttpError(502, "infographic could not be read");
      return Response.json({ info: info.data });
    }

    if (body.mode === "guide") {
      const guide = await generate({
        system: SYSTEM,
        parts: [
          ...parts,
          {
            text:
              `Write a study guide in ${lang}, in Markdown, with these sections: ` +
              "1) key terms with one-line definitions, 2) a comparison table (Markdown table) of the concepts students usually confuse, " +
              "3) the most likely exam questions with short model answers, 4) a one-paragraph revision checklist.",
          },
        ],
        maxOutputTokens: 32000,
      });
      return Response.json({ guide });
    }

    // Mock exam: a longer quiz across up to three files, answered against a timer in the browser.
    const text = await generate({
      system:
        SYSTEM +
        " You write final-exam style questions. Mix multiple-choice (4 options) and true/false (options exactly [true word, false word]). " +
        "`answer` is the 0-based index of the correct option. Each explanation says briefly why.",
      parts: [...parts, { text: `Write a mock final exam of ${body.count} questions in ${lang}, covering all files evenly, with a short title.` }],
      json: z.toJSONSchema(Mock),
    });
    const parsed = Mock.safeParse(JSON.parse(text));
    if (!parsed.success) throw new HttpError(502, "exam could not be read");
    const questions = parsed.data.questions.filter((q) => q.answer >= 0 && q.answer < q.options.length);
    const ref = await adminDb()
      .collection(`users/${uid}/quizzes`)
      .add({
        fileId: body.fileIds[0],
        subjectId: String(files[0]!.meta.subjectId ?? ""),
        title: parsed.data.title,
        questions,
        mock: true,
        createdAt: FieldValue.serverTimestamp(),
      });
    return Response.json({ id: ref.id, title: parsed.data.title, questions });
  } catch (e) {
    return errorResponse(e);
  }
}
