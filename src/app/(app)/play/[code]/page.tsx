"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { MathText } from "@/components/Markdown";
import { useAuth, useI18n } from "@/components/Providers";
import { usePlay } from "@/lib/dictionary-play";
import { roomCall, serverNow, useRoom, type Player, type Room } from "@/lib/rooms";

const COLORS = ["blue", "coral", "mint", "yellow", "violet", "pink"];
const KEYS = ["أ", "ب", "ج", "د", "هـ", "و"];

/** One live challenge: the lobby, each question with a shared countdown, the answer with how everyone voted, and the final ranking. */
export default function RoomPage() {
  const { code } = useParams<{ code: string }>();
  const P = usePlay().play;
  const { user } = useAuth();
  const [joined, setJoined] = useState<"wait" | "ok" | "missing" | "full" | "error">("wait");

  useEffect(() => {
    if (!user) return;
    if (!/^\d{6}$/.test(code)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setJoined("missing");
      return;
    }
    roomCall({ action: "join", code })
      .then(() => setJoined("ok"))
      .catch((e: Error) => setJoined(e.message.includes("not found") ? "missing" : e.message.includes("full") ? "full" : "error"));
  }, [code, user]);

  const { room, players } = useRoom(code, joined === "ok");

  if (joined === "wait" || (joined === "ok" && room === undefined)) {
    return (
      <div className="card flex flex-col items-center gap-3 p-8 text-center">
        <span className="spinner" />
        <p className="t-md t-muted">{P.loading}</p>
      </div>
    );
  }
  if (joined !== "ok" || !room) {
    return (
      <div className="card">
        <div className="state">
          <Icon name="alert" size={28} />
          <p className="t-md">{joined === "full" ? P.full : joined === "error" ? P.error : P.notFound}</p>
          <Link href="/play" className="btn btn-soft">{P.title}</Link>
        </div>
      </div>
    );
  }
  return <Live code={code} room={room} players={players} me={user!.uid} />;
}

function Live({ code, room, players, me }: { code: string; room: Room; players: Player[]; me: string }) {
  const P = usePlay().play;
  const { fmt, t } = useI18n();
  const isHost = room.host === me;
  const mine = players.find((p) => p.id === me);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [now, setNow] = useState(() => serverNow());

  useEffect(() => {
    if (room.state !== "question") return;
    const id = setInterval(() => setNow(serverNow()), 250);
    return () => clearInterval(id);
  }, [room.state]);

  const left = Math.max(0, Math.ceil((room.qStart + room.limit * 1000 - now) / 1000));
  const allAnswered = players.length > 0 && players.every((p) => p.answeredIndex >= room.index);

  // The host's page moves the room on once time is up or everyone has answered. If the host's page is
  // closed, the players' pages do it a few seconds later, and move on from a shown answer after 25 s.
  const revealed = useRef(-1);
  const hostAway = !isHost && now - room.qStart > room.limit * 1000 + 6000;
  useEffect(() => {
    if (room.state !== "question" || revealed.current === room.index) return;
    if (isHost ? left > 0 && !allAnswered : !hostAway) return;
    revealed.current = room.index;
    void roomCall({ action: "reveal", code }).catch(() => (revealed.current = -1));
  }, [isHost, hostAway, room.state, room.index, left, allAnswered, code]);
  const advanced = useRef(-2);
  const stuck = !isHost && room.state === "reveal" && now - (room.revealAt ?? now) > 27_000;
  useEffect(() => {
    if (!stuck || advanced.current === room.index) return;
    advanced.current = room.index;
    void roomCall({ action: "next", code, from: room.index }).catch(() => (advanced.current = -2));
  }, [stuck, room.index, code]);

  const act = async (action: "next" | "reveal") => {
    setBusy(true);
    try {
      await roomCall({ action, code });
    } catch {
      setNote(P.error);
    }
    setBusy(false);
  };
  const answer = async (choice: number) => {
    setNote("");
    try {
      await roomCall({ action: "answer", code, index: room.index, choice });
    } catch (e) {
      setNote((e as Error).message.includes("late") ? P.late : P.error);
    }
  };
  const invite = async () => {
    const url = `${window.location.origin}/play/${code}`;
    const text = fmt(P.inviteText, { title: room.title, app: t.appName, code });
    try {
      if (navigator.share) await navigator.share({ title: room.title, text, url });
      else {
        await navigator.clipboard.writeText(`${text}\n${url}`);
        setNote(P.copied);
      }
    } catch {}
  };

  if (room.state === "lobby") {
    return (
      <div className="flex flex-col gap-4">
        <section className="card share-hero flex flex-col items-center gap-3 p-6 text-center">
          <p className="t-sm t-muted">{room.title}</p>
          <p className="t-sm">{P.code}</p>
          <strong className="t-display tracking-[0.25em]" dir="ltr">{code}</strong>
          <button className="btn btn-soft" onClick={() => void invite()}><Icon name="share" size={18} /> {P.invite}</button>
          {note && <p className="t-sm t-muted" role="status">{note}</p>}
        </section>
        <section className="card flex flex-col gap-3 p-5">
          <h2 className="t-h3">{fmt(P.players, { n: players.length })}</h2>
          <ul className="flex flex-wrap gap-2">
            {players.map((p) => (
              <li key={p.id} className="badge badge-neutral inline-flex t-sm">
                {p.name} {p.id === me && P.you} {p.id === room.host && <span className="badge badge-primary inline-flex">{P.hostBadge}</span>}
              </li>
            ))}
          </ul>
          {isHost ? (
            <button className="btn btn-lg btn-primary" disabled={busy} onClick={() => void act("next")}><Icon name="play" size={18} /> {P.start}</button>
          ) : (
            <p className="t-md t-muted flex items-center gap-2"><span className="spinner" /> {fmt(P.waitingHost, { name: room.hostName })}</p>
          )}
        </section>
      </div>
    );
  }

  if (room.state === "done") return <Final room={room} players={players} me={me} />;

  const q = room.questions[room.index];
  const reveal = room.state === "reveal" ? room.reveal : null;
  const myChoice = mine?.choices?.[String(room.index)];
  const answered = mine ? mine.answeredIndex >= room.index : false;
  const total = Math.max(1, reveal?.counts.reduce((a, b) => a + b, 0) ?? 0);

  return (
    <div className="flex flex-col gap-4">
      <section className="card flex flex-col gap-4 p-5">
        <div className="flex items-center gap-3">
          <span className="t-sm t-muted shrink-0">{fmt(P.questionN, { i: room.index + 1, n: room.total })}</span>
          <div className="progress flex-1" aria-hidden>
            <span style={{ inlineSize: `${reveal ? 0 : (left / room.limit) * 100}%` }} />
          </div>
          {!reveal && <strong className={`t-md shrink-0 ${left <= 5 ? "text-error" : ""}`} aria-live="off">{fmt(P.secs, { n: left })}</strong>}
        </div>
        <h2 className="t-h3"><MathText>{q?.question ?? ""}</MathText></h2>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {q?.options.map((opt, j) => {
            const cls = reveal ? (j === reveal.answer ? "opt-right" : j === myChoice ? "opt-wrong" : "") : myChoice === j ? "opt-picked" : "";
            return (
              <button
                key={j}
                type="button"
                className={`opt opt-live subj-${COLORS[j % COLORS.length]} ${cls}`}
                disabled={answered || !!reveal || left === 0}
                aria-pressed={myChoice === j}
                onClick={() => void answer(j)}
              >
                <span className="opt-key" aria-hidden>{KEYS[j] ?? j + 1}</span>
                <span className="t-md flex-1"><MathText>{opt}</MathText></span>
                {reveal && <span className="t-sm t-muted shrink-0">{reveal.counts[j] ?? 0}</span>}
                {reveal && <span className="opt-bar" style={{ inlineSize: `${((reveal.counts[j] ?? 0) / total) * 100}%` }} aria-hidden />}
              </button>
            );
          })}
        </div>
        {!reveal && answered && <p className="t-md t-muted flex items-center gap-2" role="status"><span className="spinner" /> {P.waitOthers}</p>}
        {!reveal && <p className="t-sm t-muted">{fmt(P.answered, { n: players.filter((p) => p.answeredIndex >= room.index).length, t: players.length })}</p>}
        {reveal && mine && (
          <div className={`alert ${mine.answeredIndex >= reveal.index && mine.lastCorrect ? "alert-success" : "alert-error"} flex-col`} role="status">
            <strong>{mine.answeredIndex < reveal.index ? P.noAnswer : mine.lastCorrect ? fmt(P.right, { n: mine.lastPoints }) : P.wrong}</strong>
            {reveal.explanation && <span className="t-muted"><MathText>{reveal.explanation}</MathText></span>}
          </div>
        )}
        {note && <p className="t-sm text-error" role="alert">{note}</p>}
        {isHost && room.state === "question" && (
          <button className="btn btn-ghost" disabled={busy} onClick={() => void act("reveal")}>{P.reveal}</button>
        )}
        {isHost && reveal && (
          <button className="btn btn-lg btn-primary" disabled={busy} onClick={() => void act("next")}>
            {room.index + 1 >= room.total ? P.finalBtn : P.nextQ}
          </button>
        )}
      </section>
      {reveal && <Board players={players} me={me} max={5} />}
    </div>
  );
}

function Board({ players, me, max }: { players: Player[]; me: string; max: number }) {
  const P = usePlay().play;
  const { fmt } = useI18n();
  return (
    <section className="card flex flex-col gap-2 p-5">
      <h2 className="t-h3">{P.leaders}</h2>
      <ol className="flex flex-col gap-1">
        {players.slice(0, max).map((p, i) => (
          <li key={p.id} className={`flex items-center gap-3 rounded-lg px-3 py-2 ${p.id === me ? "bg-primary-soft" : ""}`}>
            <strong className="t-md w-6 text-center">{i + 1}</strong>
            <span className="t-md min-w-0 flex-1 truncate">{p.name} {p.id === me && P.you}</span>
            <span className="t-sm t-muted">{fmt(P.pts, { n: p.score })}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Final({ room, players, me }: { room: Room; players: Player[]; me: string }) {
  const P = usePlay().play;
  const { fmt, t } = useI18n();
  const rank = players.findIndex((p) => p.id === me) + 1;
  const podium = players.slice(0, 3);
  const share = async () => {
    const text = fmt(P.shareText, { r: rank, n: players.length, title: room.title, app: t.appName });
    try {
      if (navigator.share) await navigator.share({ text, url: window.location.origin });
      else await navigator.clipboard.writeText(`${text}\n${window.location.origin}`);
    } catch {}
  };
  return (
    <div className="flex flex-col gap-4">
      <section className="card share-hero flex flex-col items-center gap-4 p-6 text-center">
        <Icon name="award" size={40} className="text-primary" />
        <h1 className="t-h2">{P.final}</h1>
        <p className="t-sm t-muted">{room.title}</p>
        <div className="podium" aria-label={P.leaders}>
          {[1, 0, 2].map((k) =>
            podium[k] ? (
              <div key={k} className={`podium-step podium-${k + 1}`}>
                <span className="t-sm truncate">{podium[k].name}</span>
                <strong className="t-md">{fmt(P.pts, { n: podium[k].score })}</strong>
                <span className="podium-block"><strong className="t-h2">{k + 1}</strong></span>
              </div>
            ) : null,
          )}
        </div>
        {rank > 0 && <p className="t-lg">{fmt(P.rank, { r: rank, n: players.length })}</p>}
        <div className="flex flex-wrap justify-center gap-2">
          <button className="btn btn-primary" onClick={() => void share()}><Icon name="share" size={18} /> {P.share}</button>
          <Link href="/play" className="btn btn-ghost">{P.again}</Link>
        </div>
      </section>
      <Board players={players} me={me} max={50} />
    </div>
  );
}
