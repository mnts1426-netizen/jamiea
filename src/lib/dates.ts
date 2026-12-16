/* Dates shown to students: the Gregorian date with the Hijri (Umm al-Qura) date beside it. */

const fmt = (locale: string, calendar: "gregory" | "islamic-umalqura", opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(`${locale === "ar" ? "ar-SA" : "en-GB"}-u-ca-${calendar}-nu-latn`, opts);

/** "الأربعاء 16 ديسمبر 2026" */
export const gregorianLong = (d: Date, locale: string) =>
  fmt(locale, "gregory", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d);

/** "25 جمادى الآخرة 1448 هـ" */
export const hijriLong = (d: Date, locale: string) =>
  fmt(locale, "islamic-umalqura", { day: "numeric", month: "long", year: "numeric" }).format(d);

/** A short date for lists, with the Hijri day and month: "16 ديسمبر · 25 جمادى الآخرة". */
export const dualShort = (d: Date, locale: string) =>
  `${fmt(locale, "gregory", { day: "numeric", month: "short" }).format(d)} · ${fmt(locale, "islamic-umalqura", { day: "numeric", month: "long" }).format(d)}`;

/** A YYYY-MM-DD key read as a local date (not UTC midnight). */
export const fromKey = (key: string) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
};
