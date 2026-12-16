/** Daily AI requests per plan. Shared by the server (which enforces it) and the pages (which show what is left). */
export const DAILY_AI_LIMIT: Record<string, number> = { free: 15, basic: 50, premium: 150 };

/** The day the server counts AI requests by: the UTC date, so the count resets at 3 AM Riyadh time. */
export const usageDay = (d = new Date()) => d.toISOString().slice(0, 10);
