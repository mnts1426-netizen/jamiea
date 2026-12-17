import { createHash } from "node:crypto";
import { z } from "zod";
import { FieldValue } from "firebase-admin/firestore";
import { adminAuth, adminDb, errorResponse, HttpError } from "@/lib/server/firebase-admin";
import { loginToEmail } from "@/lib/access";

/* Account recovery through support, for a student with no recovery code. Anyone may send it, so it
   is rate limited by address and by username. The owner compares the answers with the account in
   the admin inbox and, if they match, issues a new recovery code (api/admin/recovery). Nothing here
   tells the sender whether the username exists. */

const Body = z.object({
  username: z.string().trim().min(3).max(120),
  contact: z.string().trim().min(5).max(120),
  subjects: z.string().trim().min(3).max(300),
  created: z.string().trim().max(120).default(""),
  last: z.string().trim().max(120).default(""),
  more: z.string().trim().max(1000).default(""),
});
const PER_DAY = 3;
const sha = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 32);

/** Counts one request against `key` for today; throws 429 past the daily limit. */
async function limit(key: string) {
  const ref = adminDb().doc(`limits/${sha(`${key}:${new Date().toISOString().slice(0, 10)}`)}`);
  const n = await adminDb().runTransaction(async (tx) => {
    const count = Number((await tx.get(ref)).data()?.count ?? 0) + 1;
    tx.set(ref, { count, at: Date.now() });
    return count;
  });
  if (n > PER_DAY) throw new HttpError(429, "too many requests");
}

export async function POST(req: Request) {
  try {
    const body = Body.parse(await req.json());
    const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0]!.trim() || "unknown";
    await limit(`ip:${ip}`);
    await limit(`user:${body.username.toLowerCase()}`);

    let uid = "";
    try {
      uid = (await adminAuth().getUserByEmail(loginToEmail(body.username))).uid;
    } catch {}
    await adminDb().collection("feedback").add({
      kind: "recovery",
      message: [body.subjects, body.created, body.last, body.more].filter(Boolean).join("\n"),
      claims: { subjects: body.subjects, created: body.created, last: body.last, more: body.more },
      contact: body.contact,
      page: "/login",
      uid,
      name: "",
      username: body.username,
      status: "open",
      createdAt: FieldValue.serverTimestamp(),
    });
    return Response.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
