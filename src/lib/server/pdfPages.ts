import "server-only";
import { PDFDocument } from "pdf-lib";
import { HttpError } from "./firebase-admin";

/** Pages from a spec like "1-20" or "5,7,9-12" (1-based), kept within the document and at most `max`. */
export function parsePages(spec: string, count: number, max = 300): number[] {
  const out = new Set<number>();
  const plain = spec.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/\s*[-–]\s*/g, "-");
  for (const piece of plain.split(/[,،\s]+/)) {
    const m = piece.match(/^(\d+)(?:\s*[-–]\s*(\d+))?$/);
    if (!m) continue;
    const a = Number(m[1]);
    const b = m[2] ? Number(m[2]) : a;
    for (let p = Math.min(a, b); p <= Math.max(a, b) && out.size < max; p++) if (p >= 1 && p <= count) out.add(p - 1);
  }
  return [...out].sort((x, y) => x - y);
}

/** A PDF (base64) cut down to the chosen pages, so a long book can be studied a chapter at a time. */
export async function pickPages(base64: string, spec: string): Promise<string> {
  const src = await PDFDocument.load(Buffer.from(base64, "base64"), { ignoreEncryption: true });
  const pages = parsePages(spec, src.getPageCount());
  if (!pages.length) throw new HttpError(400, "no such pages");
  const out = await PDFDocument.create();
  for (const p of await out.copyPages(src, pages)) out.addPage(p);
  return Buffer.from(await out.save()).toString("base64");
}
