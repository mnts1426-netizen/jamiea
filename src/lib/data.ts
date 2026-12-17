"use client";

import { useEffect, useState } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  type DocumentData,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { useAuth } from "@/components/Providers";

export type Category = "summary" | "collection" | "pastExam" | "explanation" | "notes" | "other";
export const CATEGORIES: Category[] = ["summary", "collection", "pastExam", "explanation", "notes", "other"];

export type GradeItem = { name: string; weight: number; score?: number; max: number };
export type Subject = {
  id: string;
  name: string;
  /** The ready-made sample subject (src/lib/sample.ts). */
  sample?: boolean;
  code?: string;
  /** Grades and attendance (the "Grades" page). */
  credits?: number;
  grades?: GradeItem[];
  totalLectures?: number;
  absences?: string[];
  /** The letter the student aims for; used for the expected GPA until all grades are in. */
  target?: string;
};
export type FileItem = {
  id: string;
  subjectId: string;
  name: string;
  path: string;
  size: number;
  contentType: string;
  category: Category;
  pages?: number;
  /** A recording's length in seconds, read in the browser before upload. */
  duration?: number;
  /** A web page or YouTube video added as a source (its text is kept on the server). */
  url?: string;
  source?: "web" | "youtube";
  /** For a video: the minute this part starts from (each part is 30 minutes). */
  start?: number;
  /** The cloud copy was removed after a few days: the original is on the device it was uploaded from,
      and the study tools read its saved text. */
  device?: boolean;
};
export type Priority = "low" | "medium" | "high";
export type Repeat = "none" | "daily" | "weekly";
export type Subtask = { title: string; done: boolean };
export type Task = {
  id: string;
  title: string;
  due?: string;
  time?: string;
  done: boolean;
  kind: "task" | "exam";
  subjectId?: string;
  priority?: Priority;
  repeat?: Repeat;
  subtasks?: Subtask[];
  /** Set on tasks made by the study plan, so they can be told apart and removed together. */
  planFor?: string;
};
/** weeks: every week, or only odd / even weeks of the term (for alternating schedules). */
export type Lecture = { id: string; subjectId: string; day: number; start: string; end: string; room?: string; weeks?: "all" | "odd" | "even" };
export type QuizQuestion = { type: "mcq" | "tf"; question: string; options: string[]; answer: number; explanation: string };
export type FeynmanFeedback = {
  score: number; verdict: string; correct: string[]; gaps: string[];
  mistakes: { said: string; fix: string }[]; jargon: string[]; simpler: string; questions: string[];
};
export type FeynmanAttempt = {
  id: string; topic: string; explanation: string; audience: "child" | "friend" | "teacher";
  subjectId?: string; fileId?: string; feedback: FeynmanFeedback;
};
export type Quiz = { id: string; fileId: string; subjectId: string; title: string; questions: QuizQuestion[] };
export type Session = {
  id: string;
  minutes: number;
  day: string;
  subjectId?: string;
  /** Focus mode only: how often the student left the page, seconds away, and the 0-100 score. */
  distractions?: number;
  awaySeconds?: number;
  score?: number;
  /** Hour of day (0-23) the session ended. */
  hour?: number;
};

export type Col = "chats" | "subjects" | "files" | "tasks" | "lectures" | "quizzes" | "sessions" | "cards" | "notes" | "attempts" | "expenses" | "feynman";

type ColState = { items: { id: string }[]; ready: boolean };
type Shared = { state: ColState; subs: Set<(s: ColState) => void>; stop: () => void; linger?: ReturnType<typeof setTimeout> };
/** One live listener per collection, shared by every part of the page that shows it, and kept for a while after
 * the student leaves the page, so coming back costs no new database reads. */
const shared = new Map<string, Shared>();
const LINGER_MS = 5 * 60_000;

function listen(uid: string, name: Col, order: string, cb: (s: ColState) => void): () => void {
  const key = `${uid}/${name}/${order}`;
  let entry = shared.get(key);
  if (!entry) {
    const created: Shared = { state: { items: [], ready: false }, subs: new Set(), stop: () => {} };
    const q = query(collection(db(), "users", uid, name), orderBy(order, "desc"));
    created.stop = onSnapshot(
      q,
      (snap) => {
        created.state = { items: snap.docs.map((d) => ({ id: d.id, ...(d.data() as DocumentData) })), ready: true };
        created.subs.forEach((f) => f(created.state));
      },
      () => {
        // Signed out or no access: drop the listener so the next page starts a fresh one.
        created.state = { ...created.state, ready: true };
        created.subs.forEach((f) => f(created.state));
        clearTimeout(created.linger);
        created.stop();
        shared.delete(key);
      },
    );
    shared.set(key, created);
    entry = created;
  }
  const e = entry;
  clearTimeout(e.linger);
  e.subs.add(cb);
  if (e.state.ready) cb(e.state);
  return () => {
    e.subs.delete(cb);
    if (e.subs.size) return;
    e.linger = setTimeout(() => {
      if (e.subs.size) return;
      e.stop();
      if (shared.get(key) === e) shared.delete(key);
    }, LINGER_MS);
  };
}

/** Live list of one of the signed-in student's collections. */
export function useCol<T extends { id: string }>(name: Col, order = "createdAt"): { items: T[]; ready: boolean } {
  const { user } = useAuth();
  const [state, setState] = useState<{ items: T[]; ready: boolean }>({ items: [], ready: false });
  useEffect(() => {
    if (!user) return;
    return listen(user.uid, name, order, (s) => setState(s as { items: T[]; ready: boolean }));
  }, [user, name, order]);
  return state;
}

function uid(): string {
  const u = auth().currentUser;
  if (!u) throw new Error("not signed in");
  return u.uid;
}

export const addItem = (name: Col, data: DocumentData) =>
  addDoc(collection(db(), "users", uid(), name), { ...data, createdAt: serverTimestamp() });
export const updateItem = (name: Col, id: string, data: DocumentData) => updateDoc(doc(db(), "users", uid(), name, id), data);
export const removeItem = (name: Col, id: string) => deleteDoc(doc(db(), "users", uid(), name, id));
/** A file's text, read on this device (a PDF's text layer), so the study tools can use it once the cloud copy is gone. */
export const saveFileText = (fileId: string, text: string) =>
  setDoc(doc(db(), "users", uid(), "fileText", fileId), { text, from: "device", at: serverTimestamp() });

/** Calls one of our own AI routes with the student's sign-in token. */
export function callAI<T>(route: "summarize" | "quiz" | "classify" | "chat" | "study" | "transcribe" | "transcribe-file" | "write", body: unknown): Promise<T> {
  return callApi<T>(`/api/ai/${route}`, body);
}

/** Calls one of the site's own server routes as the signed-in student. */
export async function callApi<T>(url: string, body: unknown): Promise<T> {
  return (await (await apiResponse(url, body)).json()) as T;
}

/** Streams the chat's answer: onText gets the whole text so far each time more arrives. */
export async function streamChat(body: Record<string, unknown>, onText: (text: string) => void): Promise<string> {
  const res = await apiResponse("/api/ai/chat", { ...body, stream: true });
  if (!res.body) {
    const text = await res.text();
    onText(text);
    return text;
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let text = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    text += decoder.decode(value, { stream: true });
    onText(text);
  }
  text += decoder.decode();
  if (!text.trim()) throw new Error("empty answer");
  onText(text);
  return text;
}

/** The server's response when it is OK; otherwise explains a limit or a busy service and throws. */
async function apiResponse(url: string, body: unknown): Promise<Response> {
  const token = await auth().currentUser?.getIdToken();
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    // The daily limit and a busy AI service are explained once, in a notice over the page (AiNotice).
    const text = await res.text();
    if (res.status === 429 || res.status === 503) {
      // A limit comes back as JSON with which limit and when it refreshes.
      let info: { reason?: string; resetAt?: number | null; limit?: number } = {};
      try {
        info = JSON.parse(text);
      } catch {}
      window.dispatchEvent(new CustomEvent("ai-notice", { detail: res.status === 429 ? { kind: "limit", ...info } : { kind: "busy" } }));
    }
    throw new Error(text);
  }
  return res;
}

/** The date as YYYY-MM-DD in the student's own time zone. */
export const dayKey = (d: Date) => {
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};
export const todayKey = () => dayKey(new Date());
