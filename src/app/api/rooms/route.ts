import { randomInt } from "node:crypto";
import { z } from "zod";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb, errorResponse, HttpError, requireStudent } from "@/lib/server/firebase-admin";

/* Live challenges: a student starts a room from one of their quizzes and friends join with its
   six-digit code. Every write goes through here. rooms/{code} holds the questions without their
   answers, rooms/{code}/players/{uid} each player's score; the answers sit in roomKeys/{code},
   which no browser can read. Scores reward right answers, and faster ones a little more. */

const LIMIT_S = 20; // seconds to answer each question
const GRACE_MS = 1500; // network delay we forgive
// If the host's page is closed or offline, any player may move the room on after these waits.
const HOST_AWAY_REVEAL_MS = 4000; // after the question's time is up
const HOST_AWAY_NEXT_MS = 25_000; // after the answer was shown
const MAX_PLAYERS = 50;
const LIFETIME_MS = 3 * 60 * 60 * 1000;

const Code = z.string().regex(/^\d{6}$/);
const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("create"), quizId: z.string().min(1).max(100) }),
  z.object({ action: z.literal("join"), code: Code }),
  z.object({ action: z.literal("next"), code: Code, from: z.number().int().min(-1).max(59).optional() }),
  z.object({ action: z.literal("reveal"), code: Code }),
  z.object({ action: z.literal("answer"), code: Code, index: z.number().int().min(0).max(59), choice: z.number().int().min(0).max(9) }),
]);

const clip = (v: unknown, n: number) => String(v ?? "").slice(0, n);

export async function POST(req: Request) {
  try {
    const { uid } = await requireStudent(req);
    const body = Body.parse(await req.json());
    const db = adminDb();
    const now = Date.now();

    if (body.action === "create") {
      const quiz = (await db.doc(`users/${uid}/quizzes/${body.quizId}`).get()).data();
      if (!quiz) throw new HttpError(404, "quiz not found");
      const qs = (Array.isArray(quiz.questions) ? quiz.questions : [])
        .filter((q) => q && Array.isArray(q.options) && q.options.length >= 2 && Number.isInteger(q.answer))
        .slice(0, 30);
      if (!qs.length) throw new HttpError(400, "no questions");
      let code = "";
      for (let tries = 0; tries < 8 && !code; tries++) {
        const c = String(randomInt(100000, 1000000));
        const old = (await db.doc(`rooms/${c}`).get()).data();
        if (!old || (old.expiresAt ?? 0) < now) code = c;
      }
      if (!code) throw new HttpError(409, "try again");
      const name = await playerName(uid);
      const batch = db.batch();
      batch.set(db.doc(`rooms/${code}`), {
        host: uid,
        hostName: name,
        title: clip(quiz.title, 200),
        questions: qs.map((q) => ({ question: clip(q.question, 600), options: q.options.slice(0, 6).map((o: unknown) => clip(o, 300)) })),
        total: qs.length,
        limit: LIMIT_S,
        state: "lobby",
        index: -1,
        qStart: 0,
        reveal: null,
        createdAt: FieldValue.serverTimestamp(),
        expiresAt: now + LIFETIME_MS,
      });
      batch.set(db.doc(`roomKeys/${code}`), { answers: qs.map((q) => q.answer), explanations: qs.map((q) => clip(q.explanation, 800)), expiresAt: now + LIFETIME_MS });
      batch.set(db.doc(`rooms/${code}/players/${uid}`), newPlayer(name, now));
      await batch.commit();
      return Response.json({ code, now });
    }

    const roomRef = db.doc(`rooms/${body.code}`);
    const room = (await roomRef.get()).data();
    if (!room || (room.expiresAt ?? 0) < now) throw new HttpError(404, "room not found");
    const isHost = room.host === uid;

    if (body.action === "join") {
      const me = db.doc(`rooms/${body.code}/players/${uid}`);
      if (!(await me.get()).exists) {
        const count = (await db.collection(`rooms/${body.code}/players`).count().get()).data().count;
        if (count >= MAX_PLAYERS) throw new HttpError(409, "room full");
        await me.set(newPlayer(await playerName(uid), now));
      }
      return Response.json({ code: body.code, now });
    }

    if (body.action === "next") {
      if (!isHost) {
        // A player can only move on from a shown answer the host has left for a while, and only from
        // the question they saw, so many players asking at once still move the room one step.
        const ok = room.state === "reveal" && now - (room.revealAt ?? now) > HOST_AWAY_NEXT_MS && body.from === room.index;
        if (!ok) throw new HttpError(403, "host only");
      }
      await db.runTransaction(async (tx) => {
        const cur = (await tx.get(roomRef)).data();
        if (!cur) return;
        if (!isHost && (cur.state !== "reveal" || cur.index !== body.from)) return;
        const index = (cur.index ?? -1) + 1;
        if (index >= cur.total) tx.update(roomRef, { state: "done", reveal: null });
        else tx.update(roomRef, { state: "question", index, qStart: now, reveal: null });
      });
      return Response.json({ now });
    }

    if (body.action === "reveal") {
      const hostAway = now - (room.qStart ?? now) > room.limit * 1000 + GRACE_MS + HOST_AWAY_REVEAL_MS;
      if (!isHost && !hostAway) throw new HttpError(403, "host only");
      if (room.state !== "question") return Response.json({ now });
      const keys = (await db.doc(`roomKeys/${body.code}`).get()).data();
      const index = room.index as number;
      const counts = new Array<number>(room.questions[index]?.options.length ?? 0).fill(0);
      const players = await db.collection(`rooms/${body.code}/players`).get();
      for (const p of players.docs) {
        const c = p.data().choices?.[index];
        if (Number.isInteger(c) && c < counts.length) counts[c]++;
      }
      await roomRef.update({ state: "reveal", reveal: { index, answer: keys?.answers?.[index] ?? -1, explanation: keys?.explanations?.[index] ?? "", counts }, revealAt: now });
      return Response.json({ now });
    }

    // answer
    if (room.state !== "question" || room.index !== body.index) throw new HttpError(409, "not now");
    const elapsed = now - room.qStart;
    if (elapsed > room.limit * 1000 + GRACE_MS) throw new HttpError(409, "too late");
    const keys = (await db.doc(`roomKeys/${body.code}`).get()).data();
    const correct = keys?.answers?.[body.index] === body.choice;
    const points = correct ? Math.round(500 + 500 * Math.max(0, 1 - elapsed / (room.limit * 1000))) : 0;
    const me = db.doc(`rooms/${body.code}/players/${uid}`);
    const result = await db.runTransaction(async (tx) => {
      const p = (await tx.get(me)).data();
      if (!p) throw new HttpError(403, "join first");
      if ((p.answeredIndex ?? -1) >= body.index) return { correct: p.lastCorrect, points: p.lastPoints, already: true };
      tx.update(me, {
        score: FieldValue.increment(points),
        streak: correct ? FieldValue.increment(1) : 0,
        right: FieldValue.increment(correct ? 1 : 0),
        answeredIndex: body.index,
        lastCorrect: correct,
        lastPoints: points,
        [`choices.${body.index}`]: body.choice,
      });
      return { correct, points, already: false };
    });
    return Response.json({ ...result, now });
  } catch (e) {
    return errorResponse(e);
  }
}

async function playerName(uid: string) {
  const p = (await adminDb().doc(`users/${uid}`).get()).data();
  return clip(p?.name, 40).trim() || "طالب";
}

function newPlayer(name: string, now: number) {
  return { name, score: 0, right: 0, streak: 0, answeredIndex: -1, lastCorrect: false, lastPoints: 0, choices: {}, joinedAt: now };
}
