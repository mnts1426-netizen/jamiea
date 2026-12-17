import "server-only";
import { randomBytes } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "./firebase-admin";
import { effectivePlan } from "@/lib/limits";

/* Invite a friend: each student has a code (refCodes/{code} → uid). A new account that signs up
   from the link records who invited it; when that friend first pays for a plan, the inviter gets
   REF_DAYS more days of a paid plan (the "طالب" plan if they are on the free one). */

export const REF_DAYS = 7;

export async function myCode(uid: string): Promise<string> {
  const db = adminDb();
  const user = db.doc(`users/${uid}`);
  const known = (await user.get()).data()?.refCode;
  if (typeof known === "string" && known) return known;
  for (let i = 0; i < 6; i++) {
    const code = randomBytes(5).toString("base64url").replace(/[-_]/g, "x").slice(0, 7).toLowerCase();
    const ref = db.doc(`refCodes/${code}`);
    const ok = await db.runTransaction(async (tx) => {
      if ((await tx.get(ref)).exists) return false;
      tx.set(ref, { uid, at: FieldValue.serverTimestamp() });
      tx.update(user, { refCode: code });
      return true;
    });
    if (ok) return code;
  }
  throw new Error("no free code");
}

/** Called when the owner puts a student on a paid plan: rewards whoever invited them, once. */
export async function rewardReferrer(uid: string): Promise<void> {
  const db = adminDb();
  const user = db.doc(`users/${uid}`);
  const inviter = await db.runTransaction(async (tx) => {
    const p = (await tx.get(user)).data();
    if (!p?.referredBy || p.refRewarded) return null;
    const refUser = db.doc(`users/${p.referredBy}`);
    const r = (await tx.get(refUser)).data();
    tx.update(user, { refRewarded: true });
    if (!r) return null;
    const current = effectivePlan(r.plan, r.planUntil);
    const update: Record<string, unknown> = { refPaid: FieldValue.increment(1), refDays: FieldValue.increment(REF_DAYS) };
    if (current === "free") Object.assign(update, { plan: "basic", planUntil: Date.now() + REF_DAYS * 86_400_000, planSource: "referral" });
    else if (typeof r.planUntil === "number") update.planUntil = Math.max(r.planUntil, Date.now()) + REF_DAYS * 86_400_000;
    tx.update(refUser, update);
    return p.referredBy as string;
  });
  if (inviter)
    await db.collection(`users/${inviter}/notices`).add({ kind: "referral", days: REF_DAYS, read: false, at: FieldValue.serverTimestamp() });
}
