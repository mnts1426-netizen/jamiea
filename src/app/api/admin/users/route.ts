import { rewardReferrer } from "@/lib/server/referral";
import { connection } from "next/server";
import { z } from "zod";
import { AggregateField, FieldValue, type Query } from "firebase-admin/firestore";
import { adminAuth, adminDb, errorResponse, HttpError, requireStaff } from "@/lib/server/firebase-admin";
import { currentMeter, effectivePlan, limitsFor, type Meter, type Quota } from "@/lib/limits";

/* Students for the owner and moderators: list and search, give a plan for some days, activate or suspend.
   Only the owner changes roles (adds or removes moderators). */

const PAGE = 30;

export async function GET(req: Request) {
  await connection();
  try {
    await requireStaff(req);
    const url = new URL(req.url);
    const detail = url.searchParams.get("detail");
    if (detail) return Response.json(await details(detail));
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
    // Each listed student's meter and last sign-in, read in one go.
    const now = Date.now();
    const meters = snap.size ? await db.getAll(...snap.docs.map((d) => db.doc(`users/${d.id}/usage/meter`))) : [];
    const auths = snap.size ? await adminAuth().getUsers(snap.docs.map((d) => ({ uid: d.id }))).catch(() => null) : null;
    const lastSeen = new Map(auths?.users.map((a) => [a.uid, a.metadata.lastRefreshTime ?? a.metadata.lastSignInTime ?? null]) ?? []);
    const users = snap.docs.map((d, i) => {
      const u = d.data();
      const quota = (u.quota ?? undefined) as Quota | undefined;
      const lim = limitsFor(effectivePlan(u.plan, u.planUntil, now), u.createdAt?.toMillis?.(), now, quota);
      const m = currentMeter(meters[i]?.data() as Meter | undefined, now);
      const seen = lastSeen.get(d.id);
      return {
        usage: { week: m.weekUsed, weekLimit: lim.week + m.borrowed, window: m.winUsed, windowLimit: lim.window, audio: m.audioUsed, audioLimit: lim.audioMinutes, storageMB: lim.storageMB },
        quota: quota ?? null,
        lastSeen: seen ? Date.parse(seen) : null,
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

/** One student's progress for the admin page: what they have made and used. */
async function details(uid: string) {
  const db = adminDb();
  const col = (name: string) => db.collection(`users/${uid}/${name}`);
  const [files, subjects, cards, notes, sessions, attempts, chats, contact, profile] = await Promise.all([
    col("files").aggregate({ n: AggregateField.count(), bytes: AggregateField.sum("size") }).get(),
    col("subjects").count().get(),
    col("cards").count().get(),
    col("notes").count().get(),
    col("sessions").aggregate({ n: AggregateField.count(), minutes: AggregateField.sum("minutes") }).get(),
    col("attempts").count().get(),
    col("chats").count().get(),
    db.doc(`users/${uid}/prefs/contact`).get(),
    db.doc(`users/${uid}`).get(),
  ]);
  const p = profile.data() ?? {};
  return {
    files: files.data().n,
    storageBytes: files.data().bytes ?? 0,
    subjects: subjects.data().count,
    cards: cards.data().count,
    notes: notes.data().count,
    sessions: sessions.data().n,
    focusMinutes: sessions.data().minutes ?? 0,
    quizzes: attempts.data().count,
    chats: chats.data().count,
    phone: String(contact.data()?.phone ?? ""),
    refSignups: Number(p.refSignups ?? 0),
    refPaid: Number(p.refPaid ?? 0),
    referred: Boolean(p.referredBy),
  };
}

const Delta = z.number().int().min(-100_000).max(100_000);
const Body = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("quota"),
    uid: z.string().min(1),
    quota: z.object({ window: Delta, week: Delta, audioMinutes: Delta, storageMB: Delta }),
    note: z.string().max(300).default(""),
  }),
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
      await notify(body.uid, { kind: "plan", plan: body.plan, until: update.planUntil ?? null });
      // A friend who invited this student is rewarded the first time they go on a paid plan.
      if (body.plan !== "free") await rewardReferrer(body.uid).catch((e) => console.error("referral reward failed:", e));
    }
    if (body.action === "quota") {
      // All zeros removes the change. The student is told either way.
      const q = body.quota;
      const empty = !q.window && !q.week && !q.audioMinutes && !q.storageMB;
      await ref.update({ quota: empty ? FieldValue.delete() : q });
      await notify(body.uid, { kind: "quota", quota: q, note: body.note });
    }
    if (body.action === "status") await ref.update({ status: body.status });
    if (body.action === "role") await ref.update({ role: body.role });
    return Response.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}

/** A notice the student sees in the platform (users/{uid}/notices), so changes to their account are never silent. */
function notify(uid: string, data: Record<string, unknown>) {
  return adminDb().collection(`users/${uid}/notices`).add({ ...data, read: false, at: FieldValue.serverTimestamp() });
}
