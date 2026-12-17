"use client";

/* Background sounds for studying, made in the browser with the Web Audio API:
   no sound files to download, nothing to pay for, and they loop forever without a seam.
   Each sound is built in layers (a steady bed, random close-up details panned left and right,
   and a little room echo), which is what makes real recordings feel alive. */

export type AmbientKind =
  | "rain" | "storm" | "waves" | "stream" | "forest" | "night" | "fire" | "wind" | "cafe" | "library" | "white" | "brown";
export const AMBIENT_KINDS: AmbientKind[] = [
  "rain", "storm", "waves", "stream", "forest", "night", "fire", "cafe", "library", "wind", "brown", "white",
];

let ctx: AudioContext | undefined;
let master: GainNode | undefined;
let stopCurrent: (() => void) | undefined;
let currentKind: AmbientKind | null = null;
let volume = 0.5;
const buffers = new Map<string, AudioBuffer>();

function audio(): { ctx: AudioContext; out: GainNode } {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = volume;
    // A gentle limiter so layered sounds never clip on phone speakers.
    const limit = ctx.createDynamicsCompressor();
    limit.threshold.value = -10;
    limit.ratio.value = 6;
    master.connect(limit).connect(ctx.destination);
  }
  return { ctx, out: master! };
}

/** Eight seconds of noise, made once and reused. "brown" is deep and soft, "pink" in between, "white" bright. */
function noiseBuffer(c: AudioContext, color: "white" | "pink" | "brown"): AudioBuffer {
  const hit = buffers.get(color);
  if (hit) return hit;
  const len = c.sampleRate * 8;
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
    // Cross-fade the ends so the loop point can't be heard.
    const fade = Math.floor(c.sampleRate * 0.05);
    for (let i = 0; i < fade; i++) {
      const k = i / fade;
      d[i] = d[i]! * k + d[len - fade + i]! * (1 - k);
    }
  }
  buffers.set(color, buf);
  return buf;
}

function noise(c: AudioContext, color: "white" | "pink" | "brown"): AudioBufferSourceNode {
  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c, color);
  src.loop = true;
  src.loopEnd = src.buffer.duration - 0.05;
  return src;
}

/** The sound of a room or outdoors: a short decaying tail, made from noise. */
function reverb(c: AudioContext, seconds: number, decay = 3): ConvolverNode {
  const key = `ir-${seconds}-${decay}`;
  let buf = buffers.get(key);
  if (!buf) {
    const len = Math.floor(c.sampleRate * seconds);
    buf = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    buffers.set(key, buf);
  }
  const conv = c.createConvolver();
  conv.buffer = buf;
  return conv;
}

function filter(c: AudioContext, type: BiquadFilterType, freq: number, q = 0.7) {
  const f = c.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  return f;
}

function gain(c: AudioContext, v: number) {
  const g = c.createGain();
  g.gain.value = v;
  return g;
}

/** A slow wave (seconds per cycle) that moves an audio value up and down. */
function lfo(c: AudioContext, target: AudioParam, seconds: number, depth: number, shape: OscillatorType = "sine") {
  const o = c.createOscillator();
  o.type = shape;
  const g = c.createGain();
  o.frequency.value = 1 / seconds;
  g.gain.value = depth;
  o.connect(g).connect(target);
  o.start();
  return o;
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);

function build(kind: AmbientKind): () => void {
  const { ctx: c, out } = audio();
  const nodes: AudioScheduledSourceNode[] = [];
  const timers: number[] = [];
  const bus = c.createGain();
  bus.gain.value = 0;
  bus.connect(out);
  bus.gain.linearRampToValueAtTime(1, c.currentTime + 2); // fade in

  // Room echo, shared by the close-up details of each sound.
  const wet = gain(c, 0.35);
  const room = reverb(c, kind === "library" || kind === "cafe" ? 1.6 : 2.8, kind === "night" || kind === "forest" ? 2 : 3);
  wet.connect(room).connect(bus);

  const chain = (src: AudioScheduledSourceNode, ...rest: AudioNode[]) => {
    let n: AudioNode = src;
    for (const r of rest) n = n.connect(r);
    n.connect(bus);
    src.start();
    nodes.push(src);
    return n;
  };
  const every = (fn: () => void, min: number, max: number, first = min) => {
    const tick = () => {
      fn();
      timers.push(window.setTimeout(tick, rand(min, max)));
    };
    timers.push(window.setTimeout(tick, first));
  };
  /** A short burst of filtered noise somewhere in the stereo field: a drop, a crackle, a page. */
  const burst = (o: { freq: number; q: number; level: number; attack: number; length: number; pan?: number; type?: BiquadFilterType; echo?: number; color?: "white" | "pink" | "brown" }) => {
    const t = c.currentTime + 0.01;
    const s = c.createBufferSource();
    s.buffer = noiseBuffer(c, o.color ?? "white");
    const f = filter(c, o.type ?? "bandpass", o.freq, o.q);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(o.level, t + o.attack);
    g.gain.exponentialRampToValueAtTime(0.0005, t + o.attack + o.length);
    const p = c.createStereoPanner();
    p.pan.value = o.pan ?? rand(-0.9, 0.9);
    s.connect(f).connect(g).connect(p);
    p.connect(bus);
    if (o.echo) p.connect(gain(c, o.echo)).connect(wet);
    s.start(t, rand(0, 7), o.attack + o.length + 0.05);
  };
  /** A pitched blip: a bird's note or a cricket's chirp. */
  const tone = (o: { from: number; to: number; level: number; length: number; pan: number; at?: number; type?: OscillatorType; echo?: number }) => {
    const t = c.currentTime + (o.at ?? 0.01);
    const osc = c.createOscillator();
    osc.type = o.type ?? "sine";
    osc.frequency.setValueAtTime(o.from, t);
    osc.frequency.exponentialRampToValueAtTime(o.to, t + o.length);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(o.level, t + Math.min(0.015, o.length / 3));
    g.gain.exponentialRampToValueAtTime(0.0005, t + o.length);
    const p = c.createStereoPanner();
    p.pan.value = o.pan;
    osc.connect(g).connect(p);
    p.connect(bus);
    if (o.echo) p.connect(gain(c, o.echo)).connect(wet);
    osc.start(t);
    osc.stop(t + o.length + 0.05);
  };

  if (kind === "white") chain(noise(c, "white"), filter(c, "lowpass", 9000));
  if (kind === "brown") chain(noise(c, "brown"), filter(c, "lowpass", 700), gain(c, 1.1));

  if (kind === "rain" || kind === "storm") {
    const heavy = kind === "storm";
    // The wash of rain far away, rising and falling with the gusts.
    const wash = gain(c, heavy ? 0.85 : 0.55);
    chain(noise(c, "pink"), filter(c, "highpass", 500), filter(c, "lowpass", 6500), wash);
    lfo(c, wash.gain, 13, 0.12);
    // Rain on a roof close by: a softer, darker layer.
    chain(noise(c, "brown"), filter(c, "bandpass", 1100, 0.6), gain(c, heavy ? 0.5 : 0.3));
    // Single drops landing all around: light ticks and fuller drips.
    every(() => burst({ freq: rand(2500, 7000), q: rand(4, 10), level: rand(0.08, 0.3), attack: 0.002, length: rand(0.02, 0.05), echo: 0.4 }), heavy ? 8 : 18, heavy ? 40 : 80);
    every(() => burst({ freq: rand(700, 1600), q: 3, level: rand(0.1, 0.22), attack: 0.004, length: rand(0.06, 0.12), echo: 0.6 }), 250, 900);
    if (heavy) {
      // Distant thunder: a deep rumble that builds and fades every half minute or so.
      const thunder = () => {
        const t = c.currentTime + 0.05;
        const s = noise(c, "brown");
        const g = c.createGain();
        const lp = filter(c, "lowpass", rand(90, 160));
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(rand(0.7, 1.2), t + rand(0.3, 1));
        g.gain.exponentialRampToValueAtTime(0.001, t + rand(5, 9));
        s.connect(lp).connect(g).connect(bus);
        g.connect(gain(c, 0.6)).connect(wet);
        s.start(t);
        s.stop(t + 10);
        // A crack before the closer ones.
        if (Math.random() < 0.4) burst({ freq: 400, q: 0.5, level: 0.5, attack: 0.01, length: 1.2, type: "lowpass", color: "white", echo: 1, pan: rand(-0.5, 0.5) });
      };
      every(thunder, 18_000, 40_000, 4000);
    }
  }

  if (kind === "waves") {
    // Each wave rolls in (rising brightness and volume) and draws back over the sand.
    const g = gain(c, 0.25);
    const lp = filter(c, "lowpass", 600);
    chain(noise(c, "pink"), lp, g);
    nodes.push(lfo(c, g.gain, 9, 0.22), lfo(c, lp.frequency, 9, 450));
    const g2 = gain(c, 0.15);
    const bp = filter(c, "bandpass", 2500, 0.8);
    chain(noise(c, "white"), bp, g2);
    nodes.push(lfo(c, g2.gain, 9, 0.14));
    chain(noise(c, "brown"), filter(c, "lowpass", 200), gain(c, 0.5));
    every(() => tone({ from: rand(1800, 2600), to: rand(1400, 2000), level: 0.012, length: 0.35, pan: rand(-1, 1), echo: 0.8 }), 9000, 20000, 6000); // a far gull
  }

  if (kind === "stream") {
    // Water over stones: several narrow bands wobbling quickly at different speeds.
    chain(noise(c, "pink"), filter(c, "lowpass", 1800), gain(c, 0.35));
    for (const [f, s] of [[900, 0.31], [1500, 0.23], [2300, 0.17], [3400, 0.13]] as const) {
      const g = gain(c, 0.18);
      const bp = filter(c, "bandpass", f, 6);
      const p = c.createStereoPanner();
      p.pan.value = rand(-0.7, 0.7);
      chain(noise(c, "white"), bp, g, p);
      nodes.push(lfo(c, bp.frequency, s, f * 0.25), lfo(c, g.gain, s * 1.7, 0.12));
    }
    every(() => burst({ freq: rand(600, 1400), q: 8, level: 0.15, attack: 0.005, length: 0.08, echo: 0.3 }), 120, 500); // bubbles
  }

  if (kind === "forest") {
    // Leaves in a light breeze, and birds singing short phrases at different distances.
    const g = gain(c, 0.25);
    const bp = filter(c, "bandpass", 800, 0.7);
    chain(noise(c, "pink"), bp, g);
    nodes.push(lfo(c, g.gain, 10, 0.12), lfo(c, bp.frequency, 14, 300));
    const sing = () => {
      const pan = rand(-1, 1);
      const far = Math.random() < 0.5;
      const base = rand(2200, 4800);
      const notes = Math.floor(rand(3, 9));
      let at = 0;
      for (let i = 0; i < notes; i++) {
        const len = rand(0.05, 0.16);
        const up = Math.random() < 0.5;
        tone({ from: base * (up ? 0.85 : 1.2), to: base * (up ? 1.25 : 0.8), level: far ? 0.015 : 0.045, length: len, pan, at, echo: far ? 1.2 : 0.5 });
        at += len + rand(0.02, 0.09);
      }
    };
    every(sing, 1200, 4500, 800);
  }

  if (kind === "night") {
    // Soft night air, two or three crickets each with its own rhythm, and the odd owl far away.
    chain(noise(c, "brown"), filter(c, "lowpass", 400), gain(c, 0.35));
    for (let k = 0; k < 3; k++) {
      const pitch = rand(4200, 5200);
      const pan = rand(-0.9, 0.9);
      const level = rand(0.012, 0.03);
      const chirp = () => {
        for (let i = 0; i < 3; i++) tone({ from: pitch, to: pitch * 0.98, level, length: 0.03, pan, at: i * 0.05, type: "triangle", echo: 0.4 });
      };
      every(chirp, 650, 900, k * 300);
    }
    every(() => {
      const pan = rand(-1, 1);
      tone({ from: 420, to: 390, level: 0.02, length: 0.35, pan, echo: 1.5 });
      tone({ from: 420, to: 380, level: 0.018, length: 0.6, pan, at: 0.5, echo: 1.5 });
    }, 25_000, 60_000, 12_000);
  }

  if (kind === "fire") {
    // The low roar of the flames, with crackles and the occasional pop of a log.
    const roar = gain(c, 0.55);
    chain(noise(c, "brown"), filter(c, "lowpass", 350), roar);
    nodes.push(lfo(c, roar.gain, 3.7, 0.15), lfo(c, roar.gain, 1.3, 0.08));
    chain(noise(c, "pink"), filter(c, "bandpass", 1200, 0.5), gain(c, 0.05));
    every(() => {
      const n = Math.floor(rand(1, 5));
      const pan = rand(-0.6, 0.6);
      for (let i = 0; i < n; i++)
        window.setTimeout(() => burst({ freq: rand(1800, 6000), q: rand(1, 3), level: rand(0.1, 0.35), attack: 0.001, length: rand(0.008, 0.03), pan, echo: 0.2 }), i * rand(15, 60));
    }, 60, 400);
    every(() => burst({ freq: rand(500, 1200), q: 1, level: 0.5, attack: 0.001, length: 0.09, pan: rand(-0.4, 0.4), echo: 0.5 }), 3000, 9000);
  }

  if (kind === "wind") {
    const g = gain(c, 0.55);
    const bp = filter(c, "bandpass", 500, 1.2);
    chain(noise(c, "pink"), bp, g);
    nodes.push(lfo(c, bp.frequency, 11, 300), lfo(c, g.gain, 7, 0.3));
    const whistle = filter(c, "bandpass", 1400, 18);
    const wg = gain(c, 0.08);
    chain(noise(c, "white"), whistle, wg);
    nodes.push(lfo(c, whistle.frequency, 17, 500), lfo(c, wg.gain, 13, 0.07));
  }

  if (kind === "cafe") {
    // A room full of people talking (voice-band noise that swells), cups, spoons and the espresso machine.
    const murmur = gain(c, 0.45);
    const bp = filter(c, "bandpass", 500, 0.9);
    chain(noise(c, "brown"), bp, murmur);
    nodes.push(lfo(c, murmur.gain, 3.3, 0.12), lfo(c, bp.frequency, 5, 150));
    const talk = gain(c, 0.12);
    const formant = filter(c, "bandpass", 1100, 2);
    chain(noise(c, "pink"), formant, talk);
    nodes.push(lfo(c, formant.frequency, 0.7, 300), lfo(c, talk.gain, 0.45, 0.08));
    every(() => {
      const pan = rand(-0.8, 0.8);
      const f = rand(2400, 4200);
      tone({ from: f, to: f, level: 0.025, length: 0.5, pan, echo: 0.8 });
      if (Math.random() < 0.5) tone({ from: f * 1.5, to: f * 1.5, level: 0.012, length: 0.35, pan, at: 0.12, echo: 0.8 });
    }, 2500, 7000, 1500);
    every(() => burst({ freq: 3000, q: 0.7, level: 0.04, attack: 0.3, length: 2.5, type: "highpass", pan: rand(-0.5, 0.5), echo: 0.5 }), 40_000, 90_000, 20_000);
  }

  if (kind === "library") {
    // A big quiet room: air conditioning, pages turning, a pencil, footsteps far off.
    chain(noise(c, "brown"), filter(c, "lowpass", 220), gain(c, 0.5));
    chain(noise(c, "pink"), filter(c, "bandpass", 300, 0.5), gain(c, 0.05));
    every(() => {
      const pan = rand(-0.8, 0.8);
      burst({ freq: rand(2500, 4000), q: 0.8, level: 0.05, attack: 0.08, length: 0.35, pan, echo: 0.6, color: "pink" });
    }, 6000, 16000, 3000);
    every(() => {
      const pan = rand(-0.6, 0.6);
      const strokes = Math.floor(rand(4, 12));
      for (let i = 0; i < strokes; i++)
        window.setTimeout(() => burst({ freq: rand(4000, 7000), q: 2, level: 0.02, attack: 0.01, length: rand(0.06, 0.15), pan, echo: 0.2 }), i * rand(120, 220));
    }, 9000, 22000, 7000);
    every(() => {
      const pan = rand(-1, 1);
      for (let i = 0; i < 4; i++)
        window.setTimeout(() => burst({ freq: 180, q: 1, level: 0.08, attack: 0.005, length: 0.12, pan, type: "lowpass", color: "brown", echo: 1 }), i * 550);
    }, 25_000, 50_000, 15_000);
  }

  return () => {
    timers.forEach((id) => window.clearTimeout(id));
    const t = c.currentTime;
    bus.gain.cancelScheduledValues(t);
    bus.gain.setValueAtTime(bus.gain.value, t);
    bus.gain.linearRampToValueAtTime(0, t + 0.8); // fade out
    window.setTimeout(() => {
      nodes.forEach((n) => { try { n.stop(); } catch {} });
      bus.disconnect();
      wet.disconnect();
    }, 900);
  };
}

/** Plays a sound (replacing the one playing), or stops with null. Must follow a tap or click. */
export function playAmbient(kind: AmbientKind | null) {
  stopCurrent?.();
  stopCurrent = undefined;
  currentKind = kind;
  if (!kind) return;
  // iPhone: play through the silent switch like a music app (Safari 17+), not like a ringtone.
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  if (session) session.type = "playback";
  void audio().ctx.resume();
  stopCurrent = build(kind);
}

export function setAmbientVolume(v: number) {
  volume = v;
  if (master && ctx) master.gain.setTargetAtTime(v, ctx.currentTime, 0.1);
}

export const ambientState = () => ({ kind: currentKind, volume });
