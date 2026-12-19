import { z } from "zod";
import { FieldValue } from "firebase-admin/firestore";
import { adminAuth, adminDb, errorResponse } from "@/lib/server/firebase-admin";
import { loginToEmail } from "@/lib/access";
import { dailyLimit } from "@/lib/server/rate";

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

export async function POST(req: Request) {
  try {
    const body = Body.parse(await req.json());
    const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0]!.trim() || "unknown";
    await dailyLimit(`ip:${ip}`, PER_DAY);
    await dailyLimit(`user:${body.username.toLowerCase()}`, PER_DAY);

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
