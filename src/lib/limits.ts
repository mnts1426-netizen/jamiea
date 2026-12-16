/** Daily AI requests per plan. Shared by the server (which enforces it) and the pages (which show what is left). */
export const DAILY_AI_LIMIT: Record<string, number> = { free: 15, basic: 50, premium: 150 };

/** A free account in its first day gets fewer AI requests, so making many accounts can't use up the shared quota. */
export const NEW_ACCOUNT_LIMIT = 5;
export const NEW_ACCOUNT_MS = 24 * 60 * 60 * 1000;

/** The day's AI limit for this account. createdAt is the account's creation time in ms, when known. */
export function aiLimit(plan: string | undefined, createdAt?: number, now = Date.now()): number {
  const base = DAILY_AI_LIMIT[plan ?? "free"] ?? DAILY_AI_LIMIT.free;
  const isNew = (plan ?? "free") === "free" && createdAt !== undefined && now - createdAt < NEW_ACCOUNT_MS;
  return isNew ? Math.min(base, NEW_ACCOUNT_LIMIT) : base;
}

/** The day the server counts AI requests by: the UTC date, so the count resets at 3 AM Riyadh time. */
export const usageDay = (d = new Date()) => d.toISOString().slice(0, 10);
