import { dayKey, type Session, type Task } from "@/lib/data";

/* Points, streaks, levels and badges, all worked out from the student's own sessions and tasks,
   so nothing extra is stored and the numbers can never drift apart. */

export const POINTS = { perMinute: 1, focusBonus: 10, focusBonusFrom: 90, perTask: 5, perStreakDay: 5 };
export const LEVEL_SIZE = 250;

export const sessionPoints = (s: Pick<Session, "minutes" | "score">) =>
  Math.round(s.minutes * POINTS.perMinute) + ((s.score ?? 0) >= POINTS.focusBonusFrom ? POINTS.focusBonus : 0);

/** Consecutive days with study up to today (or up to yesterday, if today has none yet). */
export function streaks(days: Set<string>): { current: number; best: number } {
  const step = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  let cursor = new Date();
  if (!days.has(dayKey(cursor))) cursor = step(cursor, -1);
  let current = 0;
  while (days.has(dayKey(cursor))) {
    current++;
    cursor = step(cursor, -1);
  }
  const parse = (k: string) => new Date(Number(k.slice(0, 4)), Number(k.slice(5, 7)) - 1, Number(k.slice(8, 10)));
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of [...days].sort()) {
    run = prev && dayKey(step(parse(prev), 1)) === d ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return { current, best: Math.max(best, current) };
}

export type BadgeKey = "first" | "streak3" | "streak7" | "hours10" | "perfect" | "sessions30" | "tasks20" | "early";

export function progress(sessions: Session[], tasks: Task[]) {
  const days = new Set(sessions.map((s) => s.day));
  const { current, best } = streaks(days);
  const minutes = sessions.reduce((n, s) => n + (s.minutes || 0), 0);
  const tasksDone = tasks.filter((t) => t.done).length;
  const points =
    sessions.reduce((n, s) => n + sessionPoints(s), 0) + tasksDone * POINTS.perTask + days.size * POINTS.perStreakDay;
  const level = Math.floor(points / LEVEL_SIZE) + 1;
  const earned: Record<BadgeKey, boolean> = {
    first: sessions.length > 0,
    streak3: best >= 3,
    streak7: best >= 7,
    hours10: minutes >= 600,
    perfect: sessions.some((s) => s.distractions === 0 && (s.score ?? 0) >= 100),
    sessions30: sessions.length >= 30,
    tasks20: tasksDone >= 20,
    early: sessions.some((s) => s.hour !== undefined && s.hour < 8),
  };
  // Minutes per day for the last 7 days, oldest first.
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const key = dayKey(d);
    return { day: d, minutes: sessions.filter((s) => s.day === key).reduce((n, s) => n + s.minutes, 0) };
  });
  return { points, level, toNext: level * LEVEL_SIZE - points, levelProgress: (points % LEVEL_SIZE) / LEVEL_SIZE, streak: current, best, minutes, tasksDone, earned, week };
}
