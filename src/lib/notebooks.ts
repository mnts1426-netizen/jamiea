"use client";

import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp, setDoc, updateDoc, where, writeBatch } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

/* Handwritten notebooks ("دفاتري"). A notebook is users/{uid}/notebooks/{id}; each page's ink is its own document,
   users/{uid}/notebookPages/{id}_{n}, so one busy page can never push the notebook past Firestore's 1 MB limit. */

export type Paper = "blank" | "lined" | "grid" | "dots";
export type Tool = "pen" | "highlighter" | "eraser";
/** One stroke: tool, colour (a CSS variable name or hex), width in page units, and points as [x0, y0, x1, y1, ...]. */
export type Stroke = { t: Exclude<Tool, "eraser">; c: string; w: number; p: number[] };
export type Notebook = {
  id: string;
  title: string;
  subjectId?: string;
  paper: Paper;
  /** "pdf": the pages are a PDF file from the student's files, with ink on top. */
  kind: "blank" | "pdf";
  fileId?: string;
  pages: number;
  updatedAt?: { toMillis?: () => number };
};

/** Every page is drawn on a 1000 x 1414 sheet (A4), then scaled to the screen. */
export const PAGE_W = 1000;
export const PAGE_H = 1414;

const uid = () => {
  const u = auth().currentUser;
  if (!u) throw new Error("not signed in");
  return u.uid;
};
const pageRef = (nb: string, n: number) => doc(db(), "users", uid(), "notebookPages", `${nb}_${n}`);

export const createNotebook = (data: Omit<Notebook, "id" | "updatedAt">) =>
  addDoc(collection(db(), "users", uid(), "notebooks"), { ...data, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });

export const getNotebook = async (id: string): Promise<Notebook | null> => {
  const s = await getDoc(doc(db(), "users", uid(), "notebooks", id));
  return s.exists() ? ({ id: s.id, ...s.data() } as Notebook) : null;
};

export const updateNotebook = (id: string, data: Partial<Omit<Notebook, "id">>) =>
  updateDoc(doc(db(), "users", uid(), "notebooks", id), { ...data, updatedAt: serverTimestamp() });

export async function loadPage(nb: string, n: number): Promise<Stroke[]> {
  const s = await getDoc(pageRef(nb, n));
  return (s.data()?.strokes as Stroke[] | undefined) ?? [];
}

export const savePage = (nb: string, n: number, strokes: Stroke[]) =>
  setDoc(pageRef(nb, n), { nb, n, strokes, updatedAt: serverTimestamp() });

/** Removes one page and shifts the pages after it down by one. */
export async function deletePage(nb: string, n: number, total: number) {
  for (let i = n; i < total - 1; i++) await savePage(nb, i, await loadPage(nb, i + 1));
  await deleteDoc(pageRef(nb, total - 1));
  await updateNotebook(nb, { pages: Math.max(1, total - 1) });
}

export async function deleteNotebook(nb: string) {
  const pages = await getDocs(query(collection(db(), "users", uid(), "notebookPages"), where("nb", "==", nb)));
  const batch = writeBatch(db());
  pages.docs.forEach((d) => batch.delete(d.ref));
  batch.delete(doc(db(), "users", uid(), "notebooks", nb));
  await batch.commit();
}

/* Ink colours are part of the saved strokes, so they are fixed values, not theme variables:
   the page itself always stays light (like real paper), in dark mode too. */
export const PEN_COLORS = ["#1F2937", "#2449E0", "#D92D20", "#1E8E5A", "#7A3FE4", "#C2560C"];
export const HIGHLIGHT_COLORS = ["#FFD60A", "#5EE89A", "#FF8CC6", "#7DB8FF"];
export const SIZES: Record<Exclude<Tool, "eraser">, number[]> = { pen: [2.5, 4, 7], highlighter: [16, 24, 34] };
