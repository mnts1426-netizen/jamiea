import "server-only";
import { DOCX, PPTX } from "@/lib/fileTypes";

/** The text of a Word or PowerPoint file, or null for any other type. */
export async function officeText(contentType: string, buf: Buffer): Promise<string | null> {
  if (contentType === DOCX) {
    const mammoth = await import("mammoth");
    const { value } = await mammoth.extractRawText({ buffer: buf });
    return value.trim() || "(empty document)";
  }
  if (contentType === PPTX) {
    const { default: JSZip } = await import("jszip");
    const zip = await JSZip.loadAsync(buf);
    const slides = Object.keys(zip.files)
      .map((name) => ({ name, n: Number(/^ppt\/slides\/slide(\d+)\.xml$/.exec(name)?.[1]) }))
      .filter((s) => s.n > 0)
      .sort((a, b) => a.n - b.n);
    const out: string[] = [];
    for (const s of slides) {
      const xml = await zip.file(s.name)!.async("string");
      // Each paragraph's runs joined, paragraphs on their own lines.
      const paras = xml.split(/<\/a:p>/).map((p) => [...p.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => decode(m[1]!)).join("")).filter(Boolean);
      if (paras.length) out.push(`--- Slide ${s.n} ---\n${paras.join("\n")}`);
    }
    return out.join("\n\n") || "(no text on the slides)";
  }
  return null;
}

const decode = (s: string) =>
  s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
