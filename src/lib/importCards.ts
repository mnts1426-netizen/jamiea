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

/** A note's field as plain text: no HTML, sounds, images or cloze marks. */
const ankiField = (s: string) =>
  clean(
    s
      .replace(/\[sound:[^\]]*\]/g, "")
      .replace(/<img[^>]*>/gi, "")
      .replace(/\{\{c\d+::([\s\S]*?)(::[\s\S]*?)?\}\}/g, "$1")
      .replace(/<\/(div|p|li)>/gi, " "),
  ).replace(/\s+/g, " ");

/** Cards from an Anki package (.apkg / .colpkg), read in the browser: the package is a zip holding the
    collection as an SQLite database (zstd-compressed in recent Anki). The first field of each note is
    the front and the second the back. The SQLite reader and its WebAssembly file load only when needed. */
export async function parseApkg(file: Blob, max = 300): Promise<ImportedCard[]> {
  const { default: JSZip } = await import("jszip");
  const zip = await JSZip.loadAsync(file);
  let bytes: Uint8Array | null = null;
  const modern = zip.file("collection.anki21b");
  if (modern) {
    const { decompress } = await import("fzstd");
    bytes = decompress(await modern.async("uint8array"));
  } else {
    // Older exports: collection.anki21, or collection.anki2 for the oldest format.
    const legacy = zip.file("collection.anki21") ?? zip.file("collection.anki2");
    if (legacy) bytes = await legacy.async("uint8array");
  }
  if (!bytes) return [];
  const { default: initSqlJs } = await import("sql.js");
  const SQL = await initSqlJs({ locateFile: () => "/sqljs/sql-wasm.wasm" });
  const db = new SQL.Database(bytes);
  try {
    const res = db.exec(`SELECT flds FROM notes ORDER BY id LIMIT ${Math.max(1, Math.min(max, 1000)) * 2}`);
    const out: ImportedCard[] = [];
    for (const [flds] of res[0]?.values ?? []) {
      const fields = String(flds ?? "").split("\x1f");
      // A cloze note ("{{c1::answer}}") becomes the sentence with a gap on the front and in full on the back.
      const cloze = /\{\{c\d+::/.test(fields[0] ?? "");
      const front = (cloze ? ankiField((fields[0] ?? "").replace(/\{\{c\d+::[\s\S]*?\}\}/g, "[...]")) : ankiField(fields[0] ?? "")).slice(0, 600);
      const back = (cloze ? ankiField(fields[0] ?? "") : ankiField(fields.slice(1).find((f) => ankiField(f)) ?? "")).slice(0, 1200);
      if (front && back) out.push({ front, back });
      if (out.length >= max) break;
    }
    return out;
  } finally {
    db.close();
  }
}
