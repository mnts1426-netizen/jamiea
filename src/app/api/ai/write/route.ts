import { z } from "zod";
import { errorResponse, requireStudent } from "@/lib/server/firebase-admin";
import { generate, languageName, spend } from "@/lib/server/ai";

/* Writing help for reports and assignments: fix language, rephrase in the student's own words, or plan a report. */

const Body = z.object({
  mode: z.enum(["proofread", "paraphrase", "simplify", "outline"]),
  text: z.string().min(3).max(12_000),
  locale: z.enum(["ar", "en"]).default("ar"),
});

const TASK = {
  proofread:
    "Correct the spelling, grammar and punctuation of this text, in the language it is written in. Keep the meaning and the style. " +
    "Reply with the corrected text, then a short list headed with the word for 'Changes' of the main fixes.",
  paraphrase:
    "Rewrite this text in different words with the same meaning, in the language it is written in, as a student would write it, " +
    "so it reads naturally. Keep all facts and citations. Reply with the rewritten text only.",
  simplify: "Rewrite this text in simpler, shorter sentences that a first-year student understands, in the language it is written in. Keep the facts.",
  outline:
    "The text is the topic or brief of a university report or research paper. Write a detailed outline in Markdown: " +
    "a suggested title, the sections (introduction, body sections, conclusion) with 2 to 4 bullet points each saying what to write, " +
    "the kinds of sources to look for, and a short timeline to finish it.",
};

export const maxDuration = 300;

export async function POST(req: Request) {
  try {
    const student = await requireStudent(req);
    const body = Body.parse(await req.json());
    await spend(student, "write");
    const text = await generate({
      system:
        "You are a careful academic writing tutor for university students. Help them write better in their own voice. " +
        `For the outline, write in ${languageName(body.locale)}. Use Markdown.`,
      parts: [{ text: `<text>\n${body.text}\n</text>` }, { text: TASK[body.mode] }],
      maxOutputTokens: 12000,
    });
    return Response.json({ text });
  } catch (e) {
    return errorResponse(e);
  }
}
