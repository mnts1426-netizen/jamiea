"use client";

import { useMemo, useRef, useState } from "react";
import { useI18n } from "@/components/Providers";
import { Icon } from "@/components/Icon";
import { Modal } from "@/components/Modal";
import { PlantArt, plantOf } from "@/components/StudyPlant";
import { useJoy } from "@/lib/dictionary-joy";
import { dayKey, type Session, type Subject } from "@/lib/data";
import { BRAND } from "@/lib/brand";
import { celebrate } from "@/lib/celebrate";

/* The student's last seven days as one bright card they can save as a picture and share:
   a reason to feel proud, and a free word-of-mouth for the platform. */

function weekStats(sessions: Session[], subjects: Subject[], now = new Date()) {
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - (6 - i));
    return { d, key: dayKey(d) };
  });
  const keys = new Set(days.map((x) => x.key));
  const inWeek = sessions.filter((s) => keys.has(s.day));
  const minutes = inWeek.reduce((n, s) => n + (s.minutes || 0), 0);
  const perDay = days.map((x) => ({ ...x, m: inWeek.filter((s) => s.day === x.key).reduce((n, s) => n + s.minutes, 0) }));
  const best = perDay.reduce((a, b) => (b.m > a.m ? b : a), perDay[0]);
  const bySubject = new Map<string, number>();
  for (const s of inWeek) if (s.subjectId) bySubject.set(s.subjectId, (bySubject.get(s.subjectId) ?? 0) + s.minutes);
  const topId = [...bySubject.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  return {
    hours: minutes / 60,
    sessions: inWeek.length,
    daysStudied: perDay.filter((x) => x.m > 0).length,
    best: best.m > 0 ? best : undefined,
    top: subjects.find((s) => s.id === topId)?.name,
    perDay,
  };
}

/** Draws the recap on a canvas, as a 1080x1350 picture sized for phones and social posts. */
async function drawRecap(o: { title: string; lines: [string, string][]; footer: string; rtl: boolean; art?: SVGSVGElement | null }): Promise<Blob | null> {
  const W = 1080, H = 1350;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d");
  if (!g) return null;
  const css = getComputedStyle(document.documentElement);
  const v = (name: string) => css.getPropertyValue(name).trim();
  const font = getComputedStyle(document.body).fontFamily;
  await document.fonts?.ready;
  const grad = g.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, v("--primary"));
  grad.addColorStop(1, v("--info"));
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  g.fillStyle = v("--on-primary");
  g.direction = o.rtl ? "rtl" : "ltr";
  g.textAlign = "center";
  g.font = `700 64px ${font}`;
  g.fillText(o.title, W / 2, 170);
  o.lines.forEach(([big, small], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = col === 0 ? W * 0.28 : W * 0.72;
    const y = 330 + row * 280;
    g.globalAlpha = 0.16;
    g.beginPath();
    g.roundRect(x - 220, y - 110, 440, 230, 36);
    g.fill();
    g.globalAlpha = 1;
    g.font = `700 88px ${font}`;
    g.fillText(big, x, y + 10);
    g.font = `500 38px ${font}`;
    g.fillText(small, x, y + 75);
  });
  // The student's plant, copied from the card on screen with its colours filled in.
  if (o.art) {
    const svg = new XMLSerializer().serializeToString(o.art).replace(/var\((--[a-z0-9-]+)\)/g, (_, n: string) => v(n) || "currentColor");
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    const img = new Image();
    await new Promise((r) => { img.onload = r; img.onerror = r; img.src = url; });
    g.globalAlpha = 0.35;
    g.beginPath();
    g.arc(W / 2, 960, 190, 0, Math.PI * 2);
    g.fillStyle = v("--surface");
    g.fill();
    g.globalAlpha = 1;
    if (img.naturalWidth) g.drawImage(img, W / 2 - 160, 960 - 175, 320, 320);
    URL.revokeObjectURL(url);
    g.fillStyle = v("--on-primary");
  }
  g.font = `600 40px ${font}`;
  g.fillText(o.footer, W / 2, H - 90);
  return new Promise((r) => c.toBlob(r, "image/png"));
}

export function WeekRecap({ sessions, subjects }: { sessions: Session[]; subjects: Subject[] }) {
  const J = useJoy().recap;
  const P = useJoy().plant;
  const { fmt, locale } = useI18n();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const w = useMemo(() => weekStats(sessions, subjects), [sessions, subjects]);
  const plant = plantOf(sessions);
  const dayName = (d: Date) => d.toLocaleDateString(locale === "ar" ? "ar-SA" : "en-US", { weekday: "long" });

  const art = useRef<HTMLSpanElement>(null);
  const tiles: [string, string][] = [
    w.hours >= 1 ? [w.hours.toFixed(1), J.hours] : [String(Math.round(w.hours * 60)), J.minutes],
    [String(w.sessions), J.sessions],
    [String(w.daysStudied), J.streak],
    ...(w.best ? [[dayName(w.best.d), J.best] as [string, string]] : []),
    ...(w.top ? [[w.top, J.topSubject] as [string, string]] : []),
  ];

  const picture = async () => {
    const blob = await drawRecap({ title: J.title, lines: tiles.slice(0, 4), footer: `${P.stages[plant.stage]} · ${BRAND.name}`, rtl: locale === "ar", art: art.current?.querySelector("svg") });
    return blob ? new File([blob], "my-week.png", { type: "image/png" }) : null;
  };
  const save = async () => {
    const f = await picture();
    if (!f) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(f);
    a.download = f.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    setNote(J.saved);
  };
  const share = async () => {
    const f = await picture();
    const text = fmt(J.shareText, { app: BRAND.name });
    try {
      if (f && navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f], text });
      else if (navigator.share) await navigator.share({ text });
      else await save();
    } catch {
      // The student closed the share sheet.
    }
  };

  return (
    <>
      <button
        className="btn btn-soft lift"
        onClick={() => {
          setOpen(true);
          if (w.hours > 0) celebrate("small");
        }}
      >
        <Icon name="award" size={18} /> {J.open}
      </button>
      {open && (
        <Modal title={J.title} onClose={() => setOpen(false)}>
          <div className="flex flex-col gap-4">
            <div className="recap pop-in">
              <div className="flex items-center justify-between gap-3">
                <strong className="t-h2">{J.title}</strong>
                <span ref={art} className="grid place-items-center rounded-full bg-[color-mix(in_srgb,var(--surface)_35%,transparent)]"><PlantArt stage={plant.stage} size={72} /></span>
              </div>
              {w.sessions === 0 ? (
                <p className="t-md">{J.none}</p>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {tiles.map(([big, small]) => (
                    <div key={small} className="recap-stat">
                      <strong className="t-h2 truncate">{big}</strong>
                      <span className="t-sm">{small}</span>
                    </div>
                  ))}
                </div>
              )}
              <span className="t-sm">{P.stages[plant.stage]} · {BRAND.name}</span>
            </div>
            {w.sessions > 0 && (
              <div className="flex flex-wrap gap-2">
                <button className="btn btn-primary" onClick={share}><Icon name="share" size={18} /> {J.share}</button>
                <button className="btn btn-ghost" onClick={save}><Icon name="download" size={18} /> {J.save}</button>
              </div>
            )}
            {note && <p className="t-sm text-success" role="status">{note}</p>}
          </div>
        </Modal>
      )}
    </>
  );
}
