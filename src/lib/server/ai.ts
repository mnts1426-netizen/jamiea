import "server-only";
import { createHash } from "node:crypto";
import { GoogleGenAI, type Part } from "@google/genai";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb, HttpError } from "./firebase-admin";

// Gemini has a free tier (Google AI Studio key). The model can be changed from .env without touching the code.
export const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

let client: GoogleGenAI | undefined;
export const gemini = () => (client ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }));

import { COST, currentMeter, limitsFor, usageDay, type Meter, type UsageKind } from "@/lib/limits";
import type { Student } from "./firebase-admin";

/** A lighter, cheaper model for everyday chat on the free and student plans; "متفوق" chats with the main model. */
export const CHAT_MODEL_LITE = process.env.GEMINI_CHAT_MODEL || "gemini-2.5-flash-lite";
export const chatModel = (plan: string) => (plan === "premium" ? MODEL : CHAT_MODEL_LITE);

/** Counts one AI request against the student's 5-hour window and weekly allowance (and audio minutes),
    or refuses it with when the limit resets. Also adds it to the site-wide daily totals. */
export async function spend(student: Student, kind: UsageKind, audioMinutes = 0): Promise<void> {
  const cost = COST[kind];
  const lim = limitsFor(student.plan, student.createdAt);
  const ref = adminDb().doc(`users/${student.uid}/usage/meter`);
  await adminDb().runTransaction(async (tx) => {
    const now = Date.now();
    const raw = (await tx.get(ref)).data() as Meter | undefined;
    const m = currentMeter(raw, now);
    if (cost > 0 && m.winUsed + cost > lim.window)
      throw new HttpError(429, "window limit", { reason: "window", resetAt: m.winResetAt, limit: lim.window });
    if (cost > 0 && m.weekUsed + cost > lim.week)
      throw new HttpError(429, "week limit", { reason: "week", resetAt: m.weekResetAt, limit: lim.week });
    if (audioMinutes > 0 && m.audioUsed + audioMinutes > lim.audioMinutes)
      throw new HttpError(429, "audio limit", { reason: "audio", resetAt: m.weekResetAt, limit: lim.audioMinutes });
    const next: Meter = {
      winStart: m.winResetAt ? raw!.winStart : now,
      winUsed: m.winUsed + cost,
      weekStart: m.weekResetAt ? raw!.weekStart : now,
      weekUsed: m.weekUsed + cost,
      audioUsed: Math.round((m.audioUsed + audioMinutes) * 10) / 10,
      byKind: { ...m.byKind, [kind]: (m.byKind[kind] ?? 0) + Math.max(cost, 1) },
    };
    tx.set(ref, next);
  });
  countStat("ai");
}

/** Site-wide daily totals (stats/{day}), read by the admin page. Never blocks or fails the request. */
export function countStat(field: "ai" | "aiCached" | "aiBusy"): void {
  void adminDb()
    .doc(`stats/${usageDay()}`)
    .set({ [field]: FieldValue.increment(1), day: usageDay() }, { merge: true })
    .catch(() => {});
}

/** AI answers kept by the material's content, so the same file uploaded by many students is processed once. */
export async function cachedAnswer(key: string): Promise<string | undefined> {
  const snap = await adminDb().doc(`aiCache/${key}`).get();
  const text = snap.data()?.text;
  if (typeof text === "string") countStat("aiCached");
  return typeof text === "string" ? text : undefined;
}
export function saveAnswer(key: string, text: string): void {
  // A Firestore document holds up to 1 MiB; very long answers are simply not shared.
  if (text.length > 400_000) return;
  void adminDb().doc(`aiCache/${key}`).set({ text, at: FieldValue.serverTimestamp() }).catch(() => {});
}
export const contentKey = (base64: string) => createHash("sha256").update(base64).digest("hex");

const SUPPORTED = ["application/pdf", "image/png", "image/jpeg", "image/webp", "image/heic", "image/heif", "text/plain", "text/markdown"];

/** The uploaded file as a part Gemini can read. */
export function filePart(contentType: string, data: string): Part {
  if (!SUPPORTED.includes(contentType)) throw new HttpError(415, "unsupported file type");
  return { inlineData: { mimeType: contentType, data } };
}

export const languageName = (locale: unknown) => (locale === "en" ? "English" : "Arabic");

/** Runs one Gemini request and returns its text, or throws a clear error when it was blocked or empty. */
export async function generate(opts: {
  system: string;
  parts: Part[] | { role: "user" | "model"; parts: Part[] }[];
  json?: object;
  maxOutputTokens?: number;
  /** Another Gemini model for this request (the lighter chat model, for example). */
  model?: string;
}): Promise<string> {
  const contents = Array.isArray(opts.parts) && opts.parts.length && "role" in opts.parts[0]!
    ? (opts.parts as { role: "user" | "model"; parts: Part[] }[])
    : [{ role: "user" as const, parts: opts.parts as Part[] }];
  let res;
  try {
    res = await gemini().models.generateContent({
      model: opts.model ?? MODEL,
      contents,
      config: {
        systemInstruction: opts.system,
        maxOutputTokens: opts.maxOutputTokens ?? 16000,
        ...(opts.json ? { responseMimeType: "application/json", responseJsonSchema: opts.json } : {}),
      },
    });
  } catch (e) {
    const status = (e as { status?: number }).status;
    // 429 from Google means the free tier's limit for now is used up.
    if (status === 429) {
      countStat("aiBusy");
      throw new HttpError(503, "ai busy, try again shortly");
    }
    throw e;
  }
  if (res.promptFeedback?.blockReason) throw new HttpError(422, "request declined");
  const text = res.text?.trim();
  if (!text) throw new HttpError(502, "empty answer");
  return text;
}
