import { connection } from "next/server";
import { z } from "zod";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb, errorResponse, HttpError, requireAdmin } from "@/lib/server/firebase-admin";

/* Discount and gift codes, made by the owner. */

export async function GET(req: Request) {
  await connection();
  try {
    await requireAdmin(req);
    const snap = await adminDb().collection("codes").orderBy("createdAt", "desc").limit(100).get();
    return Response.json({
      codes: snap.docs.map((d) => {
        const c = d.data();
        return { code: d.id, kind: c.kind, plan: c.plan, days: c.days ?? null, percent: c.percent ?? null, maxUses: c.maxUses ?? 0, used: c.used ?? 0, expiresAt: c.expiresAt ?? null, active: c.active !== false };
      }),
    });
  } catch (e) {
    return errorResponse(e);
  }
}

const Body = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create"),
    code: z.string().trim().min(3).max(32).regex(/^[A-Za-z0-9_-]+$/),
    kind: z.enum(["grant", "discount"]),
    plan: z.enum(["basic", "premium"]),
    days: z.number().int().min(1).max(365).optional(),
    percent: z.number().int().min(1).max(100).optional(),
    maxUses: z.number().int().min(0).max(100000).default(0),
    expiresAt: z.number().int().optional(),
  }),
  z.object({ action: z.literal("toggle"), code: z.string().min(3).max(32), active: z.boolean() }),
]);

export async function POST(req: Request) {
  try {
    await requireAdmin(req);
    const body = Body.parse(await req.json());
    const ref = adminDb().doc(`codes/${body.code.toUpperCase()}`);
    if (body.action === "toggle") {
      await ref.update({ active: body.active });
      return Response.json({ ok: true });
    }
    if ((await ref.get()).exists) throw new HttpError(409, "code exists");
    if (body.kind === "grant" && !body.days) throw new HttpError(400, "days required");
    if (body.kind === "discount" && !body.percent) throw new HttpError(400, "percent required");
    await ref.set({
      kind: body.kind,
      plan: body.plan,
      ...(body.kind === "grant" ? { days: body.days } : { percent: body.percent }),
      maxUses: body.maxUses,
      used: 0,
      ...(body.expiresAt ? { expiresAt: body.expiresAt } : {}),
      active: true,
      createdAt: FieldValue.serverTimestamp(),
    });
    return Response.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
