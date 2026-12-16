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

export type Col = "subjects" | "files" | "tasks" | "lectures" | "quizzes" | "sessions" | "cards" | "notes" | "attempts" | "expenses" | "feynman";

/** Live list of one of the signed-in student's collections. */
export function useCol<T extends { id: string }>(name: Col, order = "createdAt"): { items: T[]; ready: boolean } {
  const { user } = useAuth();
  const [state, setState] = useState<{ items: T[]; ready: boolean }>({ items: [], ready: false });
  useEffect(() => {
    if (!user) return;
    const q = query(collection(db(), "users", user.uid, name), orderBy(order, "desc"));
    return onSnapshot(q, (snap) =>
      setState({ items: snap.docs.map((d) => ({ id: d.id, ...(d.data() as DocumentData) }) as T), ready: true }),
    );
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

/** Calls one of our own AI routes with the student's sign-in token. */
export function callAI<T>(route: "summarize" | "quiz" | "classify" | "chat" | "study" | "transcribe" | "write", body: unknown): Promise<T> {
  return callApi<T>(`/api/ai/${route}`, body);
}

/** Calls one of the site's own server routes as the signed-in student. */
export async function callApi<T>(url: string, body: unknown): Promise<T> {
  const token = await auth().currentUser?.getIdToken();
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await res.text());
  return (await res.json()) as T;
}

/** The date as YYYY-MM-DD in the student's own time zone. */
export const dayKey = (d: Date) => {
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};
export const todayKey = () => dayKey(new Date());
