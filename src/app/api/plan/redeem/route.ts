import { z } from "zod";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb, errorResponse, HttpError, requireStudent } from "@/lib/server/firebase-admin";
import { effectivePlan } from "@/lib/limits";

/* A code from the owner: a gift that turns on a plan for some days, or a discount saved for when the student subscribes.
   Codes live in codes/{CODE} and each student's use in codes/{CODE}/uses/{uid}; only the server touches them. */

const Body = z.object({ code: z.string().trim().min(3).max(32) });

export async function POST(req: Request) {
  try {
    const student = await requireStudent(req);
    const code = Body.parse(await req.json()).code.toUpperCase();
    const db = adminDb();
    const ref = db.doc(`codes/${code}`);
    const use = db.doc(`codes/${code}/uses/${student.uid}`);
    const user = db.doc(`users/${student.uid}`);
    const result = await db.runTransaction(async (tx) => {
      const [c, u, profile] = await Promise.all([tx.get(ref), tx.get(use), tx.get(user)]);
      const d = c.data();
      if (!d || d.active === false || (d.expiresAt && d.expiresAt < Date.now())) throw new HttpError(404, "invalid code");
      if (u.exists) throw new HttpError(409, "already used");
      if (d.maxUses && Number(d.used ?? 0) >= Number(d.maxUses)) throw new HttpError(409, "used up");
      tx.set(use, { at: FieldValue.serverTimestamp() });
      tx.update(ref, { used: FieldValue.increment(1) });
      if (d.kind === "grant") {
        // A gift never shortens a longer plan the student already has.
        const p = profile.data() ?? {};
        const current = effectivePlan(p.plan, p.planUntil);
        const base = current === d.plan && typeof p.planUntil === "number" ? Math.max(p.planUntil, Date.now()) : Date.now();
        const until = base + Number(d.days ?? 30) * 86_400_000;
        if (current === "premium" && d.plan === "basic" && (p.planUntil === undefined || p.planUntil > until)) throw new HttpError(409, "better plan active");
        tx.update(user, { plan: d.plan, planUntil: until, planSource: "code" });
        return { kind: "grant" as const, plan: d.plan, until };
      }
      tx.update(user, { discount: { code, percent: Number(d.percent ?? 0), plan: d.plan } });
      return { kind: "discount" as const, plan: d.plan, percent: Number(d.percent ?? 0) };
    });
    return Response.json(result);
  } catch (e) {
    return errorResponse(e);
  }
}
