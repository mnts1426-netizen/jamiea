import { z } from "zod";
import { errorResponse, requireStudent } from "@/lib/server/firebase-admin";
import { generate, languageName, spendQuota } from "@/lib/server/ai";

const Body = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(8000) }))
    .min(1)
    .max(30),
  locale: z.enum(["ar", "en"]).default("ar"),
  subject: z.string().max(200).optional(),
});

export async function POST(req: Request) {
  try {
    const { uid, plan } = await requireStudent(req);
    const body = Body.parse(await req.json());
    await spendQuota(uid, plan);

    const reply = await generate({
      system:
        "You are a friendly study assistant for university and college students, mostly in Saudi Arabia. " +
        "Explain university material simply and correctly, step by step, with short examples. " +
        `Answer in ${languageName(body.locale)} unless the student writes in another language. Use Markdown.` +
        (body.subject ? ` The student is currently studying: ${body.subject}.` : ""),
      parts: body.messages.map((m) => ({ role: m.role === "assistant" ? ("model" as const) : ("user" as const), parts: [{ text: m.content }] })),
    });
    return Response.json({ reply });
  } catch (e) {
    return errorResponse(e);
  }
}
