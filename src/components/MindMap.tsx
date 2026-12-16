"use client";

import { useState } from "react";

export type MapNode = { title: string; children?: MapNode[] };

const TONES = ["blue", "violet", "mint", "orange", "coral", "pink", "teal", "yellow"];

/** A mind map drawn as a tree: the root in the middle, each branch in its own colour, every branch can fold. */
export function MindMap({ map }: { map: MapNode }) {
  return (
    <div className="flex flex-col items-center gap-5">
      <div className="rounded-2xl bg-acc px-6 py-3 text-center text-lg font-bold text-acc-ink shadow-md">{map.title}</div>
      <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
        {(map.children ?? []).map((b, i) => (
          <Branch key={i} node={b} tone={TONES[i % TONES.length]!} />
        ))}
      </div>
    </div>
  );
}

function Branch({ node, tone }: { node: MapNode; tone: string }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="flex flex-col gap-2 rounded-2xl border p-3" style={{ borderColor: `var(--subj-${tone})`, background: `var(--subj-${tone}-bg)` }}>
      <button className="text-start font-bold" style={{ color: `var(--subj-${tone}-ink)` }} onClick={() => setOpen(!open)} aria-expanded={open}>
        {node.title}
      </button>
      {open && !!node.children?.length && (
        <ul className="flex flex-col gap-1.5 border-s-2 ps-3" style={{ borderColor: `var(--subj-${tone})` }}>
          {node.children.map((c, i) => (
            <li key={i} className="text-sm">
              <span className="rounded-lg bg-card px-2 py-1 font-medium">{c.title}</span>
              {!!c.children?.length && (
                <ul className="mt-1 flex flex-col gap-1 ps-4 text-xs text-mute">
                  {c.children.map((g, j) => (
                    <li key={j}>• {g.title}</li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** The mind map as an indented Markdown list, to save it as a note. */
export const mapToMarkdown = (m: MapNode, depth = 0): string =>
  `${depth === 0 ? "# " : `${"  ".repeat(depth - 1)}- `}${m.title}\n` + (m.children ?? []).map((c) => mapToMarkdown(c, depth + 1)).join("");
