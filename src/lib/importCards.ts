/* Flashcards pasted or exported from Quizlet ("Export": term, tab, definition, one per line) or Anki
   ("Notes in Plain Text": tab-separated, # lines are settings). Other separators are tried in turn. */

export type ImportedCard = { front: string; back: string };

const SEPARATORS = ["\t", ";", " - ", " — ", ",", ":"];
const clean = (s: string) =>
  s
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/^"([\s\S]*)"$/, "$1")
    .replace(/""/g, '"')
    .trim();

export function parseCards(text: string, max = 300): ImportedCard[] {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
  if (!lines.length) return [];
  // The separator that splits the most lines is tried first on every line, then the others.
  const order = SEPARATORS.map((s) => ({ s, n: lines.filter((l) => l.includes(s)).length }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n)
    .map((x) => x.s);
  if (!order.length) return [];
  const out: ImportedCard[] = [];
  for (const line of lines) {
    const sep = order.find((s) => line.indexOf(s) > 0);
    if (!sep) continue;
    const i = line.indexOf(sep);
    const front = clean(line.slice(0, i)).slice(0, 600);
    // Anki may add more fields (tags, extra) after the back: keep only the second field.
    const rest = line.slice(i + sep.length);
    const back = clean(sep === "\t" ? rest.split("\t")[0] : rest).slice(0, 1200);
    if (front && back) out.push({ front, back });
    if (out.length >= max) break;
  }
  return out;
}
