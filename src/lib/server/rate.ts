import "server-only";
import { createHash } from "node:crypto";
import { adminDb, HttpError } from "./firebase-admin";

/* A simple daily counter per key (a student, an address, a username), kept in limits/{hash},
   so one account or one address cannot flood the owner's inbox or use up the free database's daily writes.
   Each counter is one small document a day. */
const sha = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 32);

/** Counts one request against `key` for today; throws 429 once there have been more than `max`. */
export async function dailyLimit(key: string, max: number): Promise<void> {
  const ref = adminDb().doc(`limits/${sha(`${key}:${new Date().toISOString().slice(0, 10)}`)}`);
  const n = await adminDb().runTransaction(async (tx) => {
    const count = Number((await tx.get(ref)).data()?.count ?? 0) + 1;
    tx.set(ref, { count, at: Date.now() });
    return count;
  });
  if (n > max) throw new HttpError(429, "too many requests");
}
