"use client";

import { getPref } from "@/lib/prefs";

/* Small moments of joy: a burst of confetti and a short chime when the student finishes something.
   Drawn on one canvas over the page and removed when done; no library, no sound files.
   Confetti is skipped for anyone who asked their device for less motion, and both can be turned off in "مظهري". */

export type JoySettings = { confetti: boolean; sound: boolean };
export const JOY_DEFAULT: JoySettings = { confetti: true, sound: true };

/** big: a quiz with a high score or a new badge. small: a task ticked off. */
export type JoySize = "big" | "small";

const COLORS = ["--primary", "--success", "--warning", "--info", "--error"];

let ctx: AudioContext | undefined;

function chime(size: JoySize) {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    // A rising major arpeggio; the small one plays two notes.
    const notes = size === "big" ? [523.25, 659.25, 783.99, 1046.5] : [659.25, 987.77];
    const start = ctx.currentTime + 0.02;
    notes.forEach((f, i) => {
      const osc = ctx!.createOscillator();
      const gain = ctx!.createGain();
      osc.type = "sine";
      osc.frequency.value = f;
      const t = start + i * 0.09;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.07, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
      osc.connect(gain).connect(ctx!.destination);
      osc.start(t);
      osc.stop(t + 0.5);
    });
  } catch {
    // No sound on this browser: the moment still shows.
  }
}

function confetti(size: JoySize) {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, { position: "fixed", inset: "0", width: "100vw", height: "100vh", pointerEvents: "none", zIndex: "80" });
  document.body.appendChild(canvas);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  const g = canvas.getContext("2d");
  if (!g) return canvas.remove();
  g.scale(dpr, dpr);
  const css = getComputedStyle(document.documentElement);
  const colors = COLORS.map((v) => css.getPropertyValue(v).trim()).filter(Boolean);

  const count = size === "big" ? 140 : 45;
  // Big: two bursts from the lower corners. Small: one burst from the middle.
  const origins = size === "big" ? [{ x: w * 0.15, y: h * 0.75, dir: 1 }, { x: w * 0.85, y: h * 0.75, dir: -1 }] : [{ x: w / 2, y: h * 0.6, dir: 0 }];
  const parts = Array.from({ length: count }, (_, i) => {
    const o = origins[i % origins.length];
    const angle = o.dir === 0 ? -Math.PI / 2 + (Math.random() - 0.5) * 1.6 : -Math.PI / 2 + o.dir * (0.25 + Math.random() * 0.55);
    const speed = (size === "big" ? 9 : 6) + Math.random() * 6;
    return {
      x: o.x, y: o.y,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      r: 4 + Math.random() * 4, spin: Math.random() * Math.PI, vs: (Math.random() - 0.5) * 0.3,
      color: colors[i % colors.length] || "currentColor",
      round: Math.random() < 0.3,
    };
  });
  const life = size === "big" ? 2200 : 1300;
  const t0 = performance.now();
  const frame = (now: number) => {
    const t = now - t0;
    g.clearRect(0, 0, w, h);
    g.globalAlpha = Math.max(0, 1 - Math.max(0, t - life * 0.6) / (life * 0.4));
    for (const p of parts) {
      p.vy += 0.28;
      p.vx *= 0.985;
      p.vy *= 0.985;
      p.x += p.vx;
      p.y += p.vy;
      p.spin += p.vs;
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.spin);
      g.fillStyle = p.color;
      if (p.round) {
        g.beginPath();
        g.arc(0, 0, p.r * 0.6, 0, Math.PI * 2);
        g.fill();
      } else g.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2 + Math.abs(Math.cos(p.spin)) * p.r * 0.6);
      g.restore();
    }
    if (t < life) requestAnimationFrame(frame);
    else canvas.remove();
  };
  requestAnimationFrame(frame);
}

/** Celebrates once, following the student's settings and their device's motion setting. */
export function celebrate(size: JoySize = "big") {
  if (typeof window === "undefined") return;
  const s = { ...JOY_DEFAULT, ...getPref<Partial<JoySettings>>("joy", {}) };
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (s.confetti && !still) confetti(size);
  if (s.sound) chime(size);
}
