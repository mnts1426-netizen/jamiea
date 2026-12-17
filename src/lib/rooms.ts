"use client";

import { useEffect, useState } from "react";
import { collection, doc, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { callApi } from "@/lib/data";

/* Live challenges (see src/app/api/rooms/route.ts): the browser only listens; every change goes through the server. */

export type Room = {
  host: string;
  hostName: string;
  title: string;
  questions: { question: string; options: string[] }[];
  total: number;
  limit: number;
  state: "lobby" | "question" | "reveal" | "done";
  index: number;
  qStart: number;
  reveal: { index: number; answer: number; explanation: string; counts: number[] } | null;
  /** When the current answer was shown (server time). */
  revealAt?: number;
  expiresAt: number;
};
export type Player = {
  id: string;
  name: string;
  score: number;
  right: number;
  streak: number;
  answeredIndex: number;
  lastCorrect: boolean;
  lastPoints: number;
  choices: Record<string, number>;
};

/** The difference between the server's clock and this device's, so every player sees the same countdown. */
let offset = 0;
export const serverNow = () => Date.now() + offset;

export async function roomCall<T extends { now?: number }>(body: Record<string, unknown>): Promise<T> {
  const sent = Date.now();
  const r = await callApi<T>("/api/rooms", body);
  if (typeof r.now === "number") offset = r.now - (sent + Date.now()) / 2;
  return r;
}

export function useRoom(code: string, enabled: boolean) {
  const [room, setRoom] = useState<Room | null | undefined>(undefined);
  const [players, setPlayers] = useState<Player[]>([]);
  useEffect(() => {
    if (!enabled) return;
    const stopRoom = onSnapshot(
      doc(db(), "rooms", code),
      (s) => setRoom(s.exists() ? (s.data() as Room) : null),
      () => setRoom(null),
    );
    const stopPlayers = onSnapshot(
      collection(db(), "rooms", code, "players"),
      (s) => setPlayers(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Player, "id">) })).sort((a, b) => b.score - a.score)),
      () => undefined,
    );
    return () => {
      stopRoom();
      stopPlayers();
    };
  }, [code, enabled]);
  return { room, players };
}
