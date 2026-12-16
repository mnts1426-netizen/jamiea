/* Reference lists in APA 7 and MLA 9, built in the browser from what the student types. */

export type SourceKind = "book" | "article" | "website";
export type Source = {
  kind: SourceKind;
  authors: string; // one per line: "First Last" or "Last, First"
  year: string;
  title: string;
  container: string; // publisher, journal or website name
  volume?: string;
  issue?: string;
  pages?: string;
  url?: string;
  accessed?: string; // YYYY-MM-DD
};

type Name = { first: string; last: string };

const parse = (authors: string): Name[] =>
  authors
    .split(/\n|;/)
    .map((a) => a.trim())
    .filter(Boolean)
    .map((a) => {
      if (a.includes(",")) {
        const [last, first] = a.split(",").map((p) => p.trim());
        return { last: last ?? "", first: first ?? "" };
      }
      const parts = a.split(/\s+/);
      return { last: parts.pop() ?? "", first: parts.join(" ") };
    });

const initials = (first: string) =>
  first
    .split(/[\s-]+/)
    .filter(Boolean)
    .map((p) => `${p[0]!.toUpperCase()}.`)
    .join(" ");

const end = (s: string) => (/[.?!]$/.test(s) ? s : `${s}.`);

export function apa(s: Source): string {
  const names = parse(s.authors).map((n) => (n.first ? `${n.last}, ${initials(n.first)}` : n.last));
  const who =
    names.length === 0 ? "" : names.length === 1 ? names[0]! : names.length <= 20 ? `${names.slice(0, -1).join(", ")}, & ${names.at(-1)}` : names[0]!;
  const year = `(${s.year || "n.d."}).`;
  const lead = who ? `${end(who)} ${year}` : `${end(s.title)} ${year}`;
  if (s.kind === "book") return `${lead} ${who ? `*${end(s.title)}*` : ""} ${s.container ? end(s.container) : ""}`.replace(/\s+/g, " ").trim();
  if (s.kind === "article") {
    const vol = s.volume ? `, *${s.volume}*${s.issue ? `(${s.issue})` : ""}` : "";
    return `${lead} ${end(s.title)} *${s.container}*${vol}${s.pages ? `, ${s.pages}` : ""}.${s.url ? ` ${s.url}` : ""}`.replace(/\s+/g, " ").trim();
  }
  return `${lead} *${s.title}*. ${s.container ? end(s.container) : ""}${s.url ? ` ${s.url}` : ""}`.replace(/\s+/g, " ").trim();
}

const MONTHS = ["Jan.", "Feb.", "Mar.", "Apr.", "May", "June", "July", "Aug.", "Sept.", "Oct.", "Nov.", "Dec."];

export function mla(s: Source): string {
  const n = parse(s.authors);
  const who =
    n.length === 0 ? "" : n.length === 1 ? `${n[0]!.last}${n[0]!.first ? `, ${n[0]!.first}` : ""}` : n.length === 2 ? `${n[0]!.last}, ${n[0]!.first}, and ${n[1]!.first} ${n[1]!.last}` : `${n[0]!.last}, ${n[0]!.first}, et al`;
  const lead = who ? `${end(who)} ` : "";
  const acc = s.accessed ? (() => {
    const [y, m, d] = s.accessed.split("-");
    return ` Accessed ${Number(d)} ${MONTHS[Number(m) - 1]} ${y}.`;
  })() : "";
  if (s.kind === "book") return `${lead}*${end(s.title)}* ${s.container ? `${s.container}, ` : ""}${s.year}.`.replace(/\s+/g, " ").trim();
  if (s.kind === "article")
    return `${lead}"${end(s.title)}" *${s.container}*${s.volume ? `, vol. ${s.volume}` : ""}${s.issue ? `, no. ${s.issue}` : ""}, ${s.year}${s.pages ? `, pp. ${s.pages}` : ""}.${s.url ? ` ${s.url}.` : ""}`
      .replace(/\s+/g, " ")
      .trim();
  return `${lead}"${end(s.title)}" *${s.container}*${s.year ? `, ${s.year}` : ""}${s.url ? `, ${s.url}` : ""}.${acc}`.replace(/\s+/g, " ").trim();
}

/** For copying: Markdown italics become plain text. */
export const plain = (s: string) => s.replace(/\*/g, "");
