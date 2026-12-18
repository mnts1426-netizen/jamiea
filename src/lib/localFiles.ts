"use client";

/* The original of each uploaded file, kept on the student's own device (IndexedDB). The cloud keeps a
   file only for a couple of days, long enough to sort it and read its text; after that the study tools
   read the saved text, and opening the original works on the device it was uploaded from. */

const DB = "student-files";
const STORE = "files";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(mode: IDBTransactionMode, act: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const req = act(db.transaction(STORE, mode).objectStore(STORE));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}

/** Keeps a file's original on this device. Fails quietly when the browser has no room or no IndexedDB. */
export async function keepLocal(fileId: string, file: Blob): Promise<void> {
  try {
    // Ask the browser not to clear these files when space runs low (best effort; it may say no).
    void navigator.storage?.persist?.().catch(() => false);
    await run("readwrite", (s) => s.put(file, fileId));
  } catch {
    /* No room or private browsing: the cloud copy and the saved text still serve the student. */
  }
}

export async function getLocal(fileId: string): Promise<Blob | undefined> {
  try {
    return (await run<Blob | undefined>("readonly", (s) => s.get(fileId))) ?? undefined;
  } catch {
    return undefined;
  }
}

export async function dropLocal(fileId: string): Promise<void> {
  try {
    await run("readwrite", (s) => s.delete(fileId));
  } catch {
    /* nothing to remove */
  }
}

/** A PDF's text, page by page, with a marker before each page so a range of pages can still be chosen
    later. Empty for a scanned PDF (no text layer). At most 400 pages and 900,000 characters. */
export async function pdfText(file: Blob): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  const doc = await task.promise;
  const out: string[] = [];
  let length = 0;
  let letters = 0;
  let pages = 0;
  for (let p = 1; p <= Math.min(doc.numPages, 400) && length < 900_000; p++) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    const text = content.items.map((i) => ("str" in i ? i.str + (i.hasEOL ? "\n" : " ") : "")).join("").replace(/[ \t]+/g, " ").trim();
    letters += text.replace(/\s/g, "").length;
    const piece = `[[page ${p}]]\n${text}\n`;
    out.push(piece);
    length += piece.length;
    pages++;
  }
  await task.destroy();
  // A scanned book has almost no text: its pages are pictures, which only the cloud copy can show the AI.
  return pages && letters > pages * 40 ? out.join("\n").slice(0, 900_000) : "";
}
