/* Study helpers that run in the browser: spaced repetition, GPA, attendance, calendar export. */

import { getPref, savePref } from "@/lib/prefs";

export type Card = {
  id: string;
  subjectId: string;
  front: string;
  back: string;
  /** Day the card is next due, YYYY-MM-DD. */
  due: string;
  /** Days until the next review after a correct answer. */
  interval: number;
  ease: number;
  reps: number;
  lapses?: number;
};

export type Note = { id: string; subjectId: string; title: string; body: string; kind?: "note" | "transcript" | "guide" };

export type Attempt = {
  id: string;
  subjectId: string;
  title: string;
  score: number;
  total: number;
  /** The questions answered wrong, kept short so the AI can find weak topics. */
  wrong: string[];
  mock?: boolean;
  day: string;
};

export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export const addDays = (key: string, n: number) => {
  const d = new Date(`${key}T12:00:00`);
  d.setDate(d.getDate() + n);
  return dayKey(d);
};

export const daysBetween = (from: string, to: string) =>
  Math.round((new Date(`${to}T12:00:00`).getTime() - new Date(`${from}T12:00:00`).getTime()) / 86_400_000);

export type Rating = 0 | 1 | 2 | 3; // again, hard, good, easy

/** SM-2 style scheduling: a card you know moves further away, a card you forget comes back tomorrow. */
export function schedule(card: Pick<Card, "interval" | "ease" | "reps" | "lapses">, rating: Rating, today = dayKey()) {
  let { interval, ease, reps } = card;
  let lapses = card.lapses ?? 0;
  if (rating === 0) {
    reps = 0;
    interval = 1;
    lapses += 1;
    ease = Math.max(1.3, ease - 0.2);
  } else {
    reps += 1;
    if (reps === 1) interval = rating === 3 ? 3 : 1;
    else if (reps === 2) interval = rating === 1 ? 3 : 6;
    else interval = Math.round(interval * (rating === 1 ? 1.2 : rating === 3 ? ease * 1.3 : ease));
    ease = Math.max(1.3, ease + (rating === 1 ? -0.15 : rating === 3 ? 0.15 : 0));
  }
  return { interval, ease, reps, lapses, due: addDays(today, interval) };
}

export const newCard = (subjectId: string, front: string, back: string) => ({
  subjectId,
  front,
  back,
  due: dayKey(),
  interval: 0,
  ease: 2.5,
  reps: 0,
  lapses: 0,
});

/* ---------- Grades ---------- */

export type Scale = 5 | 4;
/** One row of a grading table: the lowest percent for a letter, and its points. Universities differ, so the student can edit it. */
export type GradeRow = { letter: string; min: number; points: number };
const BASE = [
  ["A+", 95, 5, 4],
  ["A", 90, 4.75, 3.75],
  ["B+", 85, 4.5, 3.5],
  ["B", 80, 4, 3],
  ["C+", 75, 3.5, 2.5],
  ["C", 70, 3, 2],
  ["D+", 65, 2.5, 1.5],
  ["D", 60, 2, 1],
  ["F", 0, 1, 0],
] as const;
export const defaultTable = (scale: Scale): GradeRow[] => BASE.map(([letter, min, p5, p4]) => ({ letter, min, points: scale === 5 ? p5 : p4 }));

const sortRows = (t: GradeRow[]) => [...t].sort((a, b) => b.min - a.min);
export const letterOf = (percent: number, table: GradeRow[]) => (sortRows(table).find((l) => percent >= l.min) ?? sortRows(table).at(-1))?.letter ?? "";
export const pointsOf = (letter: string, table: GradeRow[]) => table.find((x) => x.letter === letter)?.points ?? 0;
export const minPercentOf = (letter: string, table: GradeRow[]) => table.find((l) => l.letter === letter)?.min ?? 0;

/** GPA from courses of the term plus what was earned before. */
export function gpa(courses: { credits: number; letter: string }[], table: GradeRow[], prev?: { gpa: number; hours: number }) {
  const hours = courses.reduce((s, c) => s + c.credits, 0);
  const points = courses.reduce((s, c) => s + c.credits * pointsOf(c.letter, table), 0);
  const term = hours ? points / hours : 0;
  const allHours = hours + (prev?.hours ?? 0);
  const total = allHours ? (points + (prev ? prev.gpa * prev.hours : 0)) / allHours : 0;
  return { term, total, hours, allHours };
}

/** Percent earned so far, and the weight still to come. */
export function gradeProgress(items: { weight: number; score?: number; max: number }[]) {
  let earned = 0;
  let done = 0;
  for (const g of items) {
    if (g.score === undefined || g.score === null || Number.isNaN(g.score) || !g.max) continue;
    earned += (g.score / g.max) * g.weight;
    done += g.weight;
  }
  const totalWeight = items.reduce((s, g) => s + (g.weight || 0), 0);
  return { earned, done, left: Math.max(0, totalWeight - done), totalWeight };
}

/** The share (0-100) of the remaining work a student needs to reach a target percent. */
export function neededFor(target: number, earned: number, left: number) {
  if (left <= 0) return null;
  return ((target - earned) / left) * 100;
}

/** Many universities bar a student from the final exam at 25% absence; the student can change it. */
export const DEFAULT_DEPRIVATION = 0.25;

/* ---------- Calendar ---------- */

/** Which week of the term a day falls in, counting from the term start (week 1). */
export const termWeek = (termStart: string, day = dayKey()) => Math.floor(daysBetween(termStart, day) / 7) + 1;

const icsDate = (day: string, time?: string) => day.replaceAll("-", "") + (time ? `T${time.replace(":", "")}00` : "");
const esc = (s: string) => s.replace(/[\;,]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");

/** A calendar file Google Calendar, Apple Calendar and Outlook can import, with an alert before each event. */
export function toIcs(events: { title: string; day: string; start?: string; end?: string; weeklyUntil?: string; alertMin?: number }[]) {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//jamiea//student//AR", "CALSCALE:GREGORIAN"];
  events.forEach((e, i) => {
    lines.push("BEGIN:VEVENT", `UID:${i}-${icsDate(e.day, e.start)}@jamiea`, `DTSTAMP:${icsDate(dayKey(), "00:00")}`, `SUMMARY:${esc(e.title)}`);
    if (e.start) {
      lines.push(`DTSTART:${icsDate(e.day, e.start)}`, `DTEND:${icsDate(e.day, e.end ?? e.start)}`);
    } else {
      lines.push(`DTSTART;VALUE=DATE:${icsDate(e.day)}`, `DTEND;VALUE=DATE:${icsDate(addDays(e.day, 1))}`);
    }
    if (e.weeklyUntil) lines.push(`RRULE:FREQ=WEEKLY;UNTIL=${icsDate(e.weeklyUntil)}T235959`);
    lines.push("BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(e.title)}`, `TRIGGER:-PT${e.alertMin ?? 15}M`, "END:VALARM", "END:VEVENT");
  });
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

export function download(name: string, text: string, type = "text/calendar") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Term settings, saved to the account: when the term started and ends. */
export const termSettings = {
  get(): { start: string; end: string } {
    const v = getPref<{ start: string; end: string } | null>("term", null);
    if (v?.start && v?.end) return v;
    const today = dayKey();
    return { start: today, end: addDays(today, 7 * 16) };
  },
  set(v: { start: string; end: string }) {
    savePref("term", v);
  },
};

/** Shrinks a photo in the browser so it fits in one request (about 1 MB at most). */
export async function shrinkImage(file: File, maxSide = 1600): Promise<{ data: string; type: string }> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const canvas = Object.assign(document.createElement("canvas"), { width: Math.round(bmp.width * scale), height: Math.round(bmp.height * scale) });
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  const url = canvas.toDataURL("image/jpeg", 0.85);
  return { data: url.slice(url.indexOf(",") + 1), type: "image/jpeg" };
}

export const blobToBase64 = (b: Blob) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(",")[1] ?? "");
    r.onerror = rej;
    r.readAsDataURL(b);
  });
