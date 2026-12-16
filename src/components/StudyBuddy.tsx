"use client";

/** An illustrated study companion at a desk: writes while you focus, sips coffee on breaks. */
export function StudyBuddy({ mode, size = 220 }: { mode: "focus" | "break" | "idle"; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 220 220" role="img" aria-hidden="true" className={`buddy buddy-${mode}`}>
      <style>{`
        .buddy .hand { transform-origin: 140px 150px; }
        .buddy-focus .hand { animation: buddy-write 0.9s ease-in-out infinite; }
        .buddy-focus .head { animation: buddy-nod 4s ease-in-out infinite; transform-origin: 110px 110px; }
        .buddy-break .cup { animation: buddy-sip 3.2s ease-in-out infinite; transform-origin: 160px 150px; }
        .buddy .steam { opacity: 0; }
        .buddy-break .steam, .buddy-idle .steam { animation: buddy-steam 2.4s ease-in-out infinite; }
        .buddy .steam:nth-of-type(2) { animation-delay: 0.8s; }
        .buddy .blink { animation: buddy-blink 5s infinite; transform-origin: center 96px; transform-box: fill-box; }
        @keyframes buddy-write { 0%,100% { transform: translate(0,0) rotate(0); } 50% { transform: translate(-6px,1px) rotate(-4deg); } }
        @keyframes buddy-nod { 0%,100% { transform: rotate(0); } 50% { transform: rotate(2deg); } }
        @keyframes buddy-sip { 0%,60%,100% { transform: rotate(0); } 75% { transform: translate(-14px,-22px) rotate(-18deg); } }
        @keyframes buddy-steam { 0% { opacity: 0; transform: translateY(4px); } 40% { opacity: .7; } 100% { opacity: 0; transform: translateY(-14px); } }
        @keyframes buddy-blink { 0%,94%,100% { transform: scaleY(1); } 96% { transform: scaleY(0.1); } }
        @media (prefers-reduced-motion: reduce) { .buddy * { animation: none !important; } }
      `}</style>
      {/* lamp glow */}
      <circle cx="110" cy="120" r="96" fill="var(--primary-soft)" />
      {/* body */}
      <path d="M62 176c4-30 24-46 48-46s44 16 48 46z" fill="var(--primary)" />
      {/* head */}
      <g className="head">
        <circle cx="110" cy="96" r="30" fill="var(--subj-orange-bg)" stroke="var(--text)" strokeWidth="2.5" />
        <path d="M80 92c2-22 18-30 32-30 16 0 28 10 28 26-10-2-22-8-30-16-6 10-18 18-30 20z" fill="var(--text)" />
        <g className="blink">
          <circle cx="100" cy="100" r="3" fill="var(--text)" />
          <circle cx="122" cy="100" r="3" fill="var(--text)" />
        </g>
        <path d="M104 112q7 5 14 0" fill="none" stroke="var(--text)" strokeWidth="2.5" strokeLinecap="round" />
      </g>
      {/* desk */}
      <rect x="20" y="172" width="180" height="12" rx="6" fill="var(--text)" />
      {/* notebook */}
      <path d="M78 166l40-6 30 6-30 6z" fill="var(--surface)" stroke="var(--text)" strokeWidth="2" strokeLinejoin="round" />
      {/* writing hand with pen */}
      <g className="hand">
        <circle cx="134" cy="160" r="7" fill="var(--subj-orange-bg)" stroke="var(--text)" strokeWidth="2" />
        <path d="M134 160l14-20" stroke="var(--text)" strokeWidth="3" strokeLinecap="round" />
      </g>
      {/* coffee */}
      <g className="cup">
        <rect x="152" y="146" width="18" height="22" rx="4" fill="var(--surface)" stroke="var(--text)" strokeWidth="2" />
        <path d="M170 152h4a5 5 0 0 1 0 10h-4" fill="none" stroke="var(--text)" strokeWidth="2" />
        <path className="steam" d="M157 140q-4-6 0-12" stroke="var(--text-2)" strokeWidth="2" fill="none" strokeLinecap="round" />
        <path className="steam" d="M165 140q-4-6 0-12" stroke="var(--text-2)" strokeWidth="2" fill="none" strokeLinecap="round" />
      </g>
      {/* plant */}
      <path d="M40 172v-14" stroke="var(--success)" strokeWidth="3" />
      <ellipse cx="34" cy="154" rx="8" ry="4" fill="var(--success)" transform="rotate(-30 34 154)" />
      <ellipse cx="46" cy="150" rx="8" ry="4" fill="var(--success)" transform="rotate(30 46 150)" />
    </svg>
  );
}
