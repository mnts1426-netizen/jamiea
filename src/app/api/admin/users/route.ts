import { connection } from "next/server";
import { z } from "zod";
import type { Query } from "firebase-admin/firestore";
import { adminDb, errorResponse, HttpError, requireStaff } from "@/lib/server/firebase-admin";

/* Students for the owner and moderators: list and search, give a plan for some days, activate or suspend.
   Only the owner changes roles (adds or removes moderators). */

const PAGE = 30;

export async function GET(req: Request) {
  await connection();
  try {
    await requireStaff(req);
    const url = new URL(req.url);
    const q = (url.searchParams.get("q") ?? "").trim().toLowerCase();
    const after = url.searchParams.get("after");
    const db = adminDb();
    let query: Query = db.collection("users");
    if (q) {
      // Prefix search on the username, or on the email when the search has an @.
      const field = q.includes("@") ? "email" : "username";
      query = query.where(field, ">=", q).where(field, "<=", `${q}\uf8ff`).limit(PAGE);
    } else {
      query = query.orderBy("createdAt", "desc").limit(PAGE);
      if (after) {
        const snap = await db.doc(`users/${after}`).get();
        if (snap.exists) query = query.startAfter(snap);
      }
    }
    const [snap, total, active, pending] = await Promise.all([
      query.get(),
      db.collection("users").count().get(),
      db.collection("users").where("status", "==", "approved").count().get(),
      db.collection("users").where("status", "==", "pending").count().get(),
    ]);
    const users = snap.docs.map((d) => {
      const u = d.data();
      return {
        id: d.id,
        name: String(u.name ?? ""),
        username: String(u.username ?? ""),
        email: String(u.email ?? ""),
        plan: String(u.plan ?? "free"),
        planUntil: typeof u.planUntil === "number" ? u.planUntil : null,
        role: String(u.role ?? "student"),
        status: String(u.status ?? "pending"),
        createdAt: u.createdAt?.toMillis?.() ?? null,
      };
    });
    return Response.json({ users, total: total.data().count, active: active.data().count, pending: pending.data().count, more: !q && snap.size === PAGE });
  } catch (e) {
    return errorResponse(e);
  }
}

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("plan"), uid: z.string().min(1), plan: z.enum(["free", "basic", "premium"]), days: z.number().int().min(0).max(3650) }),
  z.object({ action: z.literal("status"), uid: z.string().min(1), status: z.enum(["approved", "suspended"]) }),
  z.object({ action: z.literal("role"), uid: z.string().min(1), role: z.enum(["student", "moderator"]) }),
]);

export async function POST(req: Request) {
  try {
    const staff = await requireStaff(req);
    const body = Body.parse(await req.json());
    const ref = adminDb().doc(`users/${body.uid}`);
    const target = (await ref.get()).data();
    if (!target) throw new HttpError(404, "no such user");
    // Nobody changes the owner's account from here, and moderators can't change other staff.
    if (target.role === "admin") throw new HttpError(403, "owner account");
    if (staff.role !== "admin" && target.role === "moderator") throw new HttpError(403, "owner only");
    if (body.action === "role" && staff.role !== "admin") throw new HttpError(403, "owner only");

    if (body.action === "plan") {
      // days 0 = no end date. Going back to free clears the end date.
      const update: Record<string, unknown> = { plan: body.plan, planSource: "admin" };
      update.planUntil = body.plan === "free" || body.days === 0 ? null : Date.now() + body.days * 86_400_000;
      await ref.update(update);
    }
    if (body.action === "status") await ref.update({ status: body.status });
    if (body.action === "role") await ref.update({ role: body.role });
    return Response.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
