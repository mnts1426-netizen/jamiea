/* How much AI each plan gets, read by the server (which enforces it) and the pages (which show what is left).

   Like Claude, there are two limits at once:
   - a short window of 5 hours, so nobody uses a whole week in one evening;
   - a weekly allowance.
   Each window starts with the first request after the last one ended. Everything is counted in "units":
   a chat message is 1, reading a whole file (summary, quiz, study tools) is 3. Audio has its own minutes. */

export type PlanId = "free" | "basic" | "premium";
export const PLANS: PlanId[] = ["free", "basic", "premium"];

export type UsageKind = "chat" | "write" | "feynman" | "summary" | "quiz" | "study" | "classify" | "transcribe" | "video" | "web" | "videoSaved";
export const USAGE_KINDS: UsageKind[] = ["chat", "summary", "quiz", "study", "feynman", "write", "transcribe", "video", "videoSaved", "web", "classify"];

/** Units per request. Sorting a new file is free: it happens on every upload. */
export const COST: Record<UsageKind, number> = { chat: 1, write: 1, feynman: 2, summary: 3, quiz: 3, study: 3, transcribe: 1, classify: 0, video: 20, web: 1, videoSaved: 2 };

export type PlanLimits = { window: number; week: number; audioMinutes: number; storageMB: number; fileMB: number };
export const LIMITS: Record<PlanId, PlanLimits> = {
  free: { window: 30, week: 100, audioMinutes: 60, storageMB: 500, fileMB: 20 },
  basic: { window: 120, week: 500, audioMinutes: 300, storageMB: 5 * 1024, fileMB: 20 },
  premium: { window: 300, week: 1200, audioMinutes: 900, storageMB: 20 * 1024, fileMB: 20 },
};

export const WINDOW_MS = 5 * 60 * 60 * 1000;
export const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** A free account in its first day gets a smaller window, so making many accounts can't drain the shared AI quota. */
export const NEW_ACCOUNT_WINDOW = 10;
export const NEW_ACCOUNT_MS = 24 * 60 * 60 * 1000;

/** The plan in force: a paid plan or trial until its end date, then free again (all data stays). */
export function effectivePlan(plan: unknown, until: unknown, now = Date.now()): PlanId {
  const p = PLANS.includes(plan as PlanId) ? (plan as PlanId) : "free";
  if (p === "free") return "free";
  const end = typeof until === "number" ? until : until && typeof (until as { toMillis?: () => number }).toMillis === "function" ? (until as { toMillis: () => number }).toMillis() : null;
  return end === null || end > now ? p : "free";
}

/** The owner's change to one student's limits, added to (or taken from) their plan's limits. Kept on users/{uid} as `quota`. */
export type Quota = { window?: number; week?: number; audioMinutes?: number; storageMB?: number };

export function limitsFor(plan: PlanId, createdAt?: number, now = Date.now(), quota?: Quota): PlanLimits {
  const plain = LIMITS[plan];
  const add = (k: keyof Quota) => Math.max(0, plain[k] + (typeof quota?.[k] === "number" ? quota[k]! : 0));
  const base: PlanLimits = quota
    ? { ...plain, window: add("window"), week: add("week"), audioMinutes: add("audioMinutes"), storageMB: add("storageMB") }
    : plain;
  const isNew = plan === "free" && createdAt !== undefined && now - createdAt < NEW_ACCOUNT_MS;
  return isNew ? { ...base, window: Math.min(base.window, NEW_ACCOUNT_WINDOW) } : base;
}

/** The usage record kept at users/{uid}/usage/meter (written by the server only). */
export type Meter = {
  winStart?: number;
  winUsed?: number;
  weekStart?: number;
  weekUsed?: number;
  audioUsed?: number;
  /** Units taken this week from next week's allowance: they raise this week's limit and next week starts with them used. */
  borrowed?: number;
  /** This week's units by kind, for the "where did it go" view. */
  byKind?: Partial<Record<UsageKind, number>>;
  /** The per-minute burst limit: when the current minute started and how many requests it has had. */
  burstStart?: number;
  burstCount?: number;
};

/** The meter as it stands now: windows that have ended count as empty, except that units borrowed
    from next week count as already used in the week after. */
export function currentMeter(m: Meter | undefined, now = Date.now()) {
  const winOpen = !!m?.winStart && now - m.winStart < WINDOW_MS;
  const weekOpen = !!m?.weekStart && now - m.weekStart < WEEK_MS;
  const borrowed = m?.borrowed ?? 0;
  return {
    winUsed: winOpen ? (m?.winUsed ?? 0) : 0,
    winResetAt: winOpen ? m!.winStart! + WINDOW_MS : null,
    weekUsed: weekOpen ? (m?.weekUsed ?? 0) : borrowed,
    /** Added to this week's limit (0 once the week has ended: it is then next week's debt, in weekUsed). */
    borrowed: weekOpen ? borrowed : 0,
    weekResetAt: weekOpen ? m!.weekStart! + WEEK_MS : null,
    audioUsed: weekOpen ? (m?.audioUsed ?? 0) : 0,
    byKind: weekOpen ? (m?.byKind ?? {}) : {},
  };
}

/** The day the site-wide statistics are counted by: the UTC date. */
export const usageDay = (d = new Date()) => d.toISOString().slice(0, 10);
