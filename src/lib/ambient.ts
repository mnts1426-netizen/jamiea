"use client";

/* Background sounds for studying, made in the browser with the Web Audio API:
   no sound files to download, nothing to pay for, and they loop forever without a seam. */

export type AmbientKind = "rain" | "storm" | "waves" | "wind" | "cafe" | "white" | "brown";
export const AMBIENT_KINDS: AmbientKind[] = ["rain", "storm", "waves", "wind", "cafe", "brown", "white"];

let ctx: AudioContext | undefined;
let master: GainNode | undefined;
let stopCurrent: (() => void) | undefined;
let currentKind: AmbientKind | null = null;
let volume = 0.5;

function audio(): { ctx: AudioContext; out: GainNode } {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = volume;
    master.connect(ctx.destination);
  }
  return { ctx, out: master! };
}

/** A few seconds of noise, looped. "brown" is deep and soft, "pink" in between, "white" bright. */
function noise(c: AudioContext, color: "white" | "pink" | "brown"): AudioBufferSourceNode {
  const len = c.sampleRate * 4;
  const buf = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let last = 0;
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (color === "white") d[i] = w * 0.35;
      else if (color === "brown") {
        last = (last + 0.02 * w) / 1.02;
        d[i] = last * 3.2;
      } else {
        b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
        b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
        d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.09;
        b6 = w * 0.115926;
      }
    }
  }
  const src = c.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  return src;
}

function filter(c: AudioContext, type: BiquadFilterType, freq: number, q = 0.7) {
  const f = c.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  return f;
}

/** A slow wave (seconds per cycle) that moves an audio value up and down. */
function lfo(c: AudioContext, target: AudioParam, seconds: number, depth: number) {
  const o = c.createOscillator();
  const g = c.createGain();
  o.frequency.value = 1 / seconds;
  g.gain.value = depth;
  o.connect(g).connect(target);
  o.start();
  return o;
}

function build(kind: AmbientKind): () => void {
  const { ctx: c, out } = audio();
  const nodes: AudioScheduledSourceNode[] = [];
  const timers: number[] = [];
  const bus = c.createGain();
  bus.gain.value = 0;
  bus.connect(out);
  bus.gain.linearRampToValueAtTime(1, c.currentTime + 1.5); // fade in

  const chain = (src: AudioScheduledSourceNode, ...rest: AudioNode[]) => {
    let n: AudioNode = src;
    for (const r of rest) n = n.connect(r);
    n.connect(bus);
    src.start();
    nodes.push(src);
  };

  if (kind === "white") chain(noise(c, "white"), filter(c, "lowpass", 9000));
  if (kind === "brown") chain(noise(c, "brown"), filter(c, "lowpass", 900));

  if (kind === "rain" || kind === "storm") {
    // steady hiss of rain, plus single drops landing close by
    const g = c.createGain();
    g.gain.value = kind === "storm" ? 0.9 : 0.6;
    chain(noise(c, "pink"), filter(c, "highpass", 600), filter(c, "lowpass", 7000), g);
    const drops = () => {
      const t = c.currentTime;
      const d = c.createBufferSource();
      d.buffer = noise(c, "white").buffer;
      const bp = filter(c, "bandpass", 2500 + Math.random() * 3500, 6);
      const dg = c.createGain();
      dg.gain.setValueAtTime(0, t);
      dg.gain.linearRampToValueAtTime(0.25 + Math.random() * 0.25, t + 0.003);
      dg.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      d.connect(bp).connect(dg).connect(bus);
      d.start(t, Math.random() * 3, 0.06);
      timers.push(window.setTimeout(drops, 20 + Math.random() * 90));
    };
    drops();
    if (kind === "storm") {
      const rg = c.createGain();
      rg.gain.value = 0.5;
      chain(noise(c, "brown"), filter(c, "lowpass", 160), rg);
      lfo(c, rg.gain, 9, 0.35);
    }
  }

  if (kind === "waves") {
    const g = c.createGain();
    g.gain.value = 0.5;
    const lp = filter(c, "lowpass", 900);
    chain(noise(c, "pink"), lp, g);
    nodes.push(lfo(c, g.gain, 8, 0.45), lfo(c, lp.frequency, 8, 500));
  }

  if (kind === "wind") {
    const g = c.createGain();
    g.gain.value = 0.6;
    const bp = filter(c, "bandpass", 500, 1.2);
    chain(noise(c, "pink"), bp, g);
    nodes.push(lfo(c, bp.frequency, 11, 300), lfo(c, g.gain, 7, 0.3));
  }

  if (kind === "cafe") {
    // low room murmur with the odd cup clink
    const g = c.createGain();
    g.gain.value = 0.7;
    const bp = filter(c, "bandpass", 450, 0.8);
    chain(noise(c, "brown"), bp, g);
    nodes.push(lfo(c, g.gain, 3.3, 0.15), lfo(c, bp.frequency, 5, 120));
    const clink = () => {
      const t = c.currentTime;
      const o = c.createOscillator();
      const og = c.createGain();
      o.frequency.value = 2200 + Math.random() * 1600;
      og.gain.setValueAtTime(0.05, t);
      og.gain.exponentialRampToValueAtTime(0.0005, t + 0.4);
      o.connect(og).connect(bus);
      o.start(t);
      o.stop(t + 0.45);
      timers.push(window.setTimeout(clink, 2500 + Math.random() * 6000));
    };
    timers.push(window.setTimeout(clink, 1500));
  }

  return () => {
    timers.forEach((id) => window.clearTimeout(id));
    const t = c.currentTime;
    bus.gain.cancelScheduledValues(t);
    bus.gain.setValueAtTime(bus.gain.value, t);
    bus.gain.linearRampToValueAtTime(0, t + 0.6); // fade out
    window.setTimeout(() => {
      nodes.forEach((n) => { try { n.stop(); } catch {} });
      bus.disconnect();
    }, 700);
  };
}

/** Plays a sound (replacing the one playing), or stops with null. Must follow a tap or click. */
export function playAmbient(kind: AmbientKind | null) {
  stopCurrent?.();
  stopCurrent = undefined;
  currentKind = kind;
  if (!kind) return;
  void audio().ctx.resume();
  stopCurrent = build(kind);
}

export function setAmbientVolume(v: number) {
  volume = v;
  if (master && ctx) master.gain.setTargetAtTime(v, ctx.currentTime, 0.1);
}

export const ambientState = () => ({ kind: currentKind, volume });
