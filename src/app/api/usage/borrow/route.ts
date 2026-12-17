import { z } from "zod";
import { adminDb, errorResponse, HttpError, requireStudent } from "@/lib/server/firebase-admin";
import { currentMeter, limitsFor, savedLots, type Meter } from "@/lib/limits";

/* "خذ من حصة الأسبوع الجاي": the student moves units from next week's allowance into this week.
   This week's limit rises by that much, and next week starts with them already used. At most one whole week ahead. */

const Body = z.object({ units: z.number().int().min(1).max(100_000) });

export async function POST(req: Request) {
  try {
    const student = await requireStudent(req);
    const { units } = Body.parse(await req.json());
    const lim = limitsFor(student.plan, student.createdAt, Date.now(), student.quota);
    const ref = adminDb().doc(`users/${student.uid}/usage/meter`);
    const result = await adminDb().runTransaction(async (tx) => {
      const now = Date.now();
      const raw = (await tx.get(ref)).data() as Meter | undefined;
      const m = currentMeter(raw, now);
      const room = lim.week - m.borrowed;
      if (units > room) throw new HttpError(400, "too much", { max: Math.max(0, room) });
      const open = !!m.weekResetAt;
      const next: Meter = {
        ...(raw ?? {}),
        // Borrowing before the first request of a week starts that week now, carrying any earlier debt.
        weekStart: open ? raw!.weekStart : now,
        weekLimit: open ? (raw!.weekLimit ?? lim.week) : lim.week,
        saved: savedLots(raw, now),
        weekUsed: m.weekUsed,
        audioUsed: m.audioUsed,
        byKind: m.byKind,
        borrowed: m.borrowed + units,
      };
      tx.set(ref, next);
      return { borrowed: next.borrowed, max: lim.week };
    });
    return Response.json(result);
  } catch (e) {
    return errorResponse(e);
  }
}
