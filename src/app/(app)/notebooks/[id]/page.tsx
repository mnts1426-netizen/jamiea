"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { getLocal } from "@/lib/localFiles";
import { useAuth, useI18n } from "@/components/Providers";
import { Icon, type IconName } from "@/components/Icon";
import { useM } from "@/lib/dictionary-mobile";
import { callApi } from "@/lib/data";
import {
  HIGHLIGHT_COLORS, PAGE_H, PAGE_W, PEN_COLORS, SIZES,
  getNotebook, loadPage, savePage, deletePage, updateNotebook,
  type Notebook, type Paper, type Stroke, type Tool,
} from "@/lib/notebooks";

type Mode = Tool | "hand";
type SaveState = "" | "saving" | "saved" | "error";
const ERASE_RADIUS = 14;

/* ---------- drawing ---------- */

function drawStroke(ctx: CanvasRenderingContext2D, s: Stroke, k: number) {
  const p = s.p;
  if (p.length < 2) return;
  ctx.save();
  ctx.strokeStyle = s.c;
  ctx.fillStyle = s.c;
  ctx.lineWidth = s.w * k;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (s.t === "highlighter") {
    ctx.globalAlpha = 0.35;
    ctx.globalCompositeOperation = "multiply";
    ctx.lineCap = "butt";
  }
  if (p.length === 2) {
    ctx.beginPath();
    ctx.arc(p[0] * k, p[1] * k, (s.w * k) / 2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(p[0] * k, p[1] * k);
    for (let i = 2; i < p.length - 2; i += 2) {
      const mx = ((p[i] + p[i + 2]) / 2) * k;
      const my = ((p[i + 1] + p[i + 3]) / 2) * k;
      ctx.quadraticCurveTo(p[i] * k, p[i + 1] * k, mx, my);
    }
    ctx.lineTo(p[p.length - 2] * k, p[p.length - 1] * k);
    ctx.stroke();
  }
  ctx.restore();
}

/** The ruled, grid or dotted paper behind the ink, in page units. */
function drawPaper(ctx: CanvasRenderingContext2D, paper: Paper, k: number, h: number) {
  ctx.fillStyle = "#FFFDF8";
  ctx.fillRect(0, 0, PAGE_W * k, h * k);
  ctx.strokeStyle = "#DCE1EA";
  ctx.fillStyle = "#C9D0DC";
  ctx.lineWidth = Math.max(1, 1.2 * k);
  const step = 44;
  if (paper === "lined") {
    for (let y = 120; y < h - 40; y += step) {
      ctx.beginPath();
      ctx.moveTo(60 * k, y * k);
      ctx.lineTo((PAGE_W - 60) * k, y * k);
      ctx.stroke();
    }
  } else if (paper === "grid") {
    for (let x = step; x < PAGE_W; x += step) { ctx.beginPath(); ctx.moveTo(x * k, 0); ctx.lineTo(x * k, h * k); ctx.stroke(); }
    for (let y = step; y < h; y += step) { ctx.beginPath(); ctx.moveTo(0, y * k); ctx.lineTo(PAGE_W * k, y * k); ctx.stroke(); }
  } else if (paper === "dots") {
    for (let x = step; x < PAGE_W; x += step)
      for (let y = step; y < h; y += step) { ctx.beginPath(); ctx.arc(x * k, y * k, 2.2 * k, 0, Math.PI * 2); ctx.fill(); }
  }
}

/** True when the point is within r of any segment of the stroke. */
function hits(s: Stroke, x: number, y: number, r: number) {
  const p = s.p;
  const rr = (r + s.w / 2) ** 2;
  if (p.length === 2) return (p[0] - x) ** 2 + (p[1] - y) ** 2 <= rr;
  for (let i = 0; i < p.length - 2; i += 2) {
    const [ax, ay, bx, by] = [p[i], p[i + 1], p[i + 2], p[i + 3]];
    const dx = bx - ax, dy = by - ay;
    const len = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / len));
    if ((ax + t * dx - x) ** 2 + (ay + t * dy - y) ** 2 <= rr) return true;
  }
  return false;
}

/* ---------- page ---------- */

/** How long after the last stroke the page is saved. Longer means fewer database writes. */
const SAVE_DELAY = 2500;

export default function NotebookPage() {
  const { id } = useParams<{ id: string }>();
  const { t, fmt } = useI18n();
  const Z = useM().zoom;
  const N = t.nb;
  const { user } = useAuth();

  const [nb, setNb] = useState<Notebook | null | undefined>(undefined);
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(1);
  const [strokes, setStrokes] = useState<Stroke[] | null>(null);
  const [mode, setMode] = useState<Mode>("pen");
  const [penColor, setPenColor] = useState(PEN_COLORS[0]);
  const [hlColor, setHlColor] = useState(HIGHLIGHT_COLORS[0]);
  const [sizeIdx, setSizeIdx] = useState(1);
  const [penOnly, setPenOnly] = useState(false);
  const [save, setSave] = useState<SaveState>("");
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [pdfState, setPdfState] = useState<"" | "loading" | "error">("");
  const [pageH, setPageH] = useState(PAGE_H);
  const [fit, setFit] = useState(0);
  // Zoom in to write small or read a dense PDF; the page scrolls sideways when it is wider than the screen.
  const [zoom, setZoom] = useState(1);
  const width = Math.round(fit * zoom);

  const wrapRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<HTMLCanvasElement>(null);
  const inkRef = useRef<HTMLCanvasElement>(null);
  const live = useRef<Stroke | null>(null);
  const history = useRef<{ undo: Stroke[][]; redo: Stroke[][] }>({ undo: [], redo: [] });
  const saveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [hist, setHist] = useState({ undo: 0, redo: 0 });
  const syncHist = () => setHist({ undo: history.current.undo.length, redo: history.current.redo.length });

  // The notebook, and for a PDF notebook the file itself.
  useEffect(() => {
    if (!user) return; // wait until the sign-in is restored after a reload
    getNotebook(id).then((n) => {
      setNb(n);
      if (n) setTotal(n.pages || 1);
    }).catch(() => setNb(null));
  }, [id, user]);

  useEffect(() => {
    if (nb?.kind !== "pdf" || !nb.fileId) return;
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPdfState("loading");
    (async () => {
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
      const r = await callApi<{ url?: string; device?: boolean }>("/api/files", { action: "open", fileId: nb.fileId });
      // A PDF whose cloud copy is gone opens from this device, where it was uploaded.
      const local = r.device ? await getLocal(nb.fileId!) : undefined;
      if (r.device && !local) throw new Error("not on this device");
      const doc = await pdfjs.getDocument(local ? { data: new Uint8Array(await local.arrayBuffer()) } : { url: r.url! }).promise;
      if (cancelled) return;
      setPdf(doc);
      setTotal(doc.numPages);
      setPdfState("");
      if (doc.numPages !== nb.pages) void updateNotebook(nb.id, { pages: doc.numPages }).catch(() => {});
    })().catch(() => !cancelled && setPdfState("error"));
    return () => {
      cancelled = true;
    };
  }, [nb]);

  // Ink for the current page.
  useEffect(() => {
    if (!nb) return;
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStrokes(null);
    history.current = { undo: [], redo: [] };
    setHist({ undo: 0, redo: 0 });
    loadPage(nb.id, page).then((s) => !cancelled && setStrokes(s)).catch(() => !cancelled && setStrokes([]));
    return () => {
      cancelled = true;
    };
  }, [nb, page]);

  // Fit the page to the available width.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setFit(Math.min(900, Math.floor(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, [nb]);

  // Sharp on high-density screens, but capped so a zoomed page stays within what phones can draw (about 4000px).
  const dpr = typeof window === "undefined" ? 1 : Math.max(1, Math.min(2, window.devicePixelRatio || 1, 4000 / Math.max(1, width)));
  const k = (width * dpr) / PAGE_W;

  // Background: paper, or the PDF page.
  useEffect(() => {
    const c = bgRef.current;
    if (!c || !width || !nb) return;
    let cancelled = false;
    (async () => {
      let h = PAGE_H;
      if (nb.kind === "pdf") {
        if (!pdf) return;
        const p = await pdf.getPage(page + 1);
        const v1 = p.getViewport({ scale: 1 });
        h = Math.round((PAGE_W * v1.height) / v1.width);
        const vp = p.getViewport({ scale: (width * dpr) / v1.width });
        c.width = Math.round(vp.width);
        c.height = Math.round(vp.height);
        if (cancelled) return;
        setPageH(h);
        await p.render({ canvas: c, canvasContext: c.getContext("2d")!, viewport: vp }).promise;
      } else {
        c.width = Math.round(PAGE_W * k);
        c.height = Math.round(PAGE_H * k);
        setPageH(PAGE_H);
        drawPaper(c.getContext("2d")!, nb.paper, k, PAGE_H);
      }
    })().catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [nb, pdf, page, width, dpr, k]);

  const redraw = useCallback(() => {
    const c = inkRef.current;
    if (!c) return;
    c.width = Math.round(PAGE_W * k);
    c.height = Math.round(pageH * k);
    const ctx = c.getContext("2d")!;
    for (const s of strokes ?? []) drawStroke(ctx, s, k);
    if (live.current) drawStroke(ctx, live.current, k);
  }, [strokes, k, pageH]);
  useEffect(redraw, [redraw]);

  /* ---------- saving ---------- */

  // Ink is saved a moment after the student stops writing (one write, not one per stroke), and at once when
  // they turn the page, leave it or switch apps. The notebook's "last edited" time is touched at most once a minute.
  const pending = useRef<{ nbId: string; n: number; strokes: Stroke[] } | null>(null);
  const touched = useRef(0);
  const flush = useCallback(() => {
    clearTimeout(saveTimer.current);
    const job = pending.current;
    if (!job) return;
    pending.current = null;
    savePage(job.nbId, job.n, job.strokes)
      .then(() => {
        setSave("saved");
        if (Date.now() - touched.current > 60_000) {
          touched.current = Date.now();
          void updateNotebook(job.nbId, {}).catch(() => {});
        }
      })
      .catch(() => setSave("error"));
  }, []);
  const persist = useCallback((next: Stroke[]) => {
    if (!nb) return;
    setSave("saving");
    clearTimeout(saveTimer.current);
    pending.current = { nbId: nb.id, n: page, strokes: next };
    saveTimer.current = setTimeout(flush, SAVE_DELAY);
  }, [nb, page, flush]);
  useEffect(() => {
    const onHide = () => document.visibilityState === "hidden" && flush();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", flush);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", flush);
      flush(); // turning the page or leaving the notebook
    };
  }, [flush, page]);

  const commit = (next: Stroke[]) => {
    history.current.undo.push(strokes ?? []);
    if (history.current.undo.length > 100) history.current.undo.shift();
    history.current.redo = [];
    syncHist();
    setStrokes(next);
    persist(next);
  };
  const undo = () => {
    const prev = history.current.undo.pop();
    if (!prev) return;
    history.current.redo.push(strokes ?? []);
    syncHist();
    setStrokes(prev);
    persist(prev);
  };
  const redo = () => {
    const nx = history.current.redo.pop();
    if (!nx) return;
    history.current.undo.push(strokes ?? []);
    syncHist();
    setStrokes(nx);
    persist(nx);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || (e.target as HTMLElement).closest("input, textarea")) return;
      if (e.key.toLowerCase() === "z") { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
      if (e.key.toLowerCase() === "y") { e.preventDefault(); redo(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  /* ---------- pointer input ---------- */

  const toPage = (e: React.PointerEvent) => {
    const r = inkRef.current!.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * PAGE_W, ((e.clientY - r.top) / r.height) * pageH];
  };
  const ignore = (e: React.PointerEvent) => mode === "hand" || (e.pointerType === "touch" && penOnly) || strokes === null;
  const erasing = useRef<Stroke[] | null>(null);

  const down = (e: React.PointerEvent) => {
    if (e.pointerType === "pen" && !penOnly) setPenOnly(true); // a stylus was used: fingers now scroll
    if (ignore(e) || e.button > 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const [x, y] = toPage(e);
    if (mode === "eraser") {
      erasing.current = strokes!;
      const left = strokes!.filter((s) => !hits(s, x, y, ERASE_RADIUS));
      if (left.length !== strokes!.length) setStrokes(left);
      return;
    }
    const tool = mode as Exclude<Tool, "eraser">;
    live.current = { t: tool, c: tool === "pen" ? penColor : hlColor, w: SIZES[tool][sizeIdx], p: [Math.round(x * 10) / 10, Math.round(y * 10) / 10] };
    redraw();
  };
  const move = (e: React.PointerEvent) => {
    if (ignore(e)) return;
    if (mode === "eraser" && erasing.current) {
      const [x, y] = toPage(e);
      setStrokes((cur) => (cur ?? []).filter((s) => !hits(s, x, y, ERASE_RADIUS)));
      return;
    }
    const s = live.current;
    if (!s) return;
    const events = e.nativeEvent.getCoalescedEvents?.() ?? [e.nativeEvent];
    const r = inkRef.current!.getBoundingClientRect();
    for (const ev of events) {
      const x = Math.round(((ev.clientX - r.left) / r.width) * PAGE_W * 10) / 10;
      const y = Math.round(((ev.clientY - r.top) / r.height) * pageH * 10) / 10;
      const lx = s.p[s.p.length - 2], ly = s.p[s.p.length - 1];
      if ((x - lx) ** 2 + (y - ly) ** 2 < 1.5) continue;
      if (s.t === "highlighter" && s.p.length >= 2) s.p.push(x, ly + (y - ly) * 0.25); // highlighters keep a steady line
      else s.p.push(x, y);
    }
    // Draw only the newest segment for speed.
    const ctx = inkRef.current!.getContext("2d")!;
    drawStroke(ctx, { ...s, p: s.p.slice(-6) }, k);
  };
  const up = () => {
    if (mode === "eraser" && erasing.current) {
      const before = erasing.current;
      erasing.current = null;
      if (strokes && strokes.length !== before.length) {
        history.current.undo.push(before);
        history.current.redo = [];
        syncHist();
        persist(strokes);
      }
      return;
    }
    const s = live.current;
    live.current = null;
    if (s) commit([...(strokes ?? []), s]);
  };

  /* ---------- pages ---------- */

  const addPage = async () => {
    if (!nb || nb.kind === "pdf") return;
    setTotal(total + 1);
    setPage(total);
    await updateNotebook(nb.id, { pages: total + 1 }).catch(() => setSave("error"));
  };
  const removePage = async () => {
    if (!nb || nb.kind === "pdf" || total <= 1 || !confirm(N.deletePage + (document.documentElement.lang === "ar" ? "؟" : "?"))) return;
    await deletePage(nb.id, page, total);
    setTotal(total - 1);
    setPage(Math.max(0, page - 1));
    setNb({ ...nb, pages: total - 1 });
  };
  const downloadPng = () => {
    const bg = bgRef.current, ink = inkRef.current;
    if (!bg || !ink) return;
    const c = document.createElement("canvas");
    c.width = ink.width;
    c.height = ink.height;
    const ctx = c.getContext("2d")!;
    ctx.drawImage(bg, 0, 0, c.width, c.height);
    ctx.drawImage(ink, 0, 0);
    const a = document.createElement("a");
    a.href = c.toDataURL("image/png");
    a.download = `${nb?.title || "page"}-${page + 1}.png`;
    a.click();
  };

  if (nb === undefined) return <div className="flex flex-col gap-4"><div className="skeleton h-10 w-64" /><div className="skeleton aspect-[1/1.3] w-full max-w-3xl" /></div>;
  if (nb === null) return (
    <div className="card"><div className="state">
      <div className="state-icon bg-error-bg text-error"><Icon name="error" size={28} /></div>
      <p className="t-md">{N.notFound}</p>
      <Link href="/notebooks" className="btn btn-soft">{N.back}</Link>
    </div></div>
  );

  const colors = mode === "highlighter" ? HIGHLIGHT_COLORS : PEN_COLORS;
  const color = mode === "highlighter" ? hlColor : penColor;
  const tools: [Mode, IconName, string][] = [["pen", "pen", N.pen], ["highlighter", "highlighter", N.highlighter], ["eraser", "eraser", N.eraser], ["hand", "hand", N.hand]];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/notebooks" className="btn btn-ghost btn-sm"><Icon name="chevronRight" size={16} className="ltr:rotate-180" />{N.back}</Link>
        <h1 className="t-h2 min-w-0 flex-1 truncate">{nb.title}</h1>
        <span className={`t-sm flex items-center gap-1 ${save === "error" ? "text-error" : "t-muted"}`} role="status">
          {save === "saving" && <><span className="spinner" aria-hidden />{N.saving}</>}
          {save === "saved" && <><Icon name="done" size={16} />{N.saved}</>}
          {save === "error" && <><Icon name="cloudOff" size={16} />{N.saveError}</>}
        </span>
      </div>

      {/* Toolbar */}
      <div className="card sticky top-2 z-20 flex flex-wrap items-center gap-2 p-2">
        <div className="tabs" role="radiogroup" aria-label={N.pen}>
          {tools.map(([m, icon, label]) => (
            <button key={m} className="tab inline-flex items-center gap-1.5" role="radio" aria-checked={mode === m} onClick={() => setMode(m)} title={label}>
              <Icon name={icon} size={18} /><span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </div>
        {(mode === "pen" || mode === "highlighter") && (
          <>
            <div className="flex items-center gap-1.5" role="radiogroup" aria-label={N.color}>
              {colors.map((c) => (
                <button key={c} role="radio" aria-checked={color === c} aria-label={c}
                  onClick={() => (mode === "pen" ? setPenColor(c) : setHlColor(c))}
                  className={`grid size-8 place-items-center rounded-full border-2 ${color === c ? "border-text" : "border-transparent"}`}>
                  <span className="size-6 rounded-full border border-border" style={{ background: c }} />
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1" role="radiogroup" aria-label={N.size}>
              {[0, 1, 2].map((i) => (
                <button key={i} role="radio" aria-checked={sizeIdx === i} aria-label={`${N.size} ${i + 1}`} onClick={() => setSizeIdx(i)}
                  className={`grid size-8 place-items-center rounded-md ${sizeIdx === i ? "bg-primary-soft" : "hover:bg-surface-2"}`}>
                  <span className="rounded-full bg-text" style={{ width: 4 + i * 4, height: 4 + i * 4 }} />
                </button>
              ))}
            </div>
          </>
        )}
        <div className="ms-auto flex items-center gap-1">
          <button className="btn btn-ghost btn-icon" onClick={undo} disabled={!hist.undo} aria-label={N.undo} title={N.undo}><Icon name="undo" size={18} /></button>
          <button className="btn btn-ghost btn-icon" onClick={redo} disabled={!hist.redo} aria-label={N.redo} title={N.redo}><Icon name="redo" size={18} /></button>
          <button className="btn btn-ghost btn-icon" onClick={() => strokes?.length && confirm(N.clearConfirm) && commit([])} aria-label={N.clear} title={N.clear}><Icon name="trash" size={18} /></button>
          <button className="btn btn-ghost btn-icon" onClick={downloadPng} aria-label={N.download} title={N.download}><Icon name="download" size={18} /></button>
        </div>
      </div>
      <label className="check t-sm t-muted self-start">
        <input type="checkbox" checked={penOnly} onChange={(e) => setPenOnly(e.target.checked)} />{N.penOnly}
      </label>

      {/* The page */}
      <div className="flex items-center justify-center gap-1 self-center" role="group" aria-label={`${Math.round(zoom * 100)}%`}>
        <button className="btn btn-ghost btn-icon" onClick={() => setZoom((z) => Math.max(1, +(z - 0.5).toFixed(1)))} disabled={zoom <= 1} aria-label={Z.out} title={Z.out}>−</button>
        <button className="btn btn-ghost btn-sm tabular-nums" onClick={() => setZoom(1)} dir="ltr" title={Z.fit}>{Math.round(zoom * 100)}%</button>
        <button className="btn btn-ghost btn-icon" onClick={() => setZoom((z) => Math.min(3, z + 0.5))} disabled={zoom >= 3} aria-label={Z.in} title={Z.in}>+</button>
      </div>
      <div ref={wrapRef} className="w-full" />
      <div className={`flex w-full flex-col ${zoom > 1 ? "items-start overflow-x-auto" : "items-center"}`}>
        {pdfState === "error" ? (
          <div className="alert alert-error" role="alert"><Icon name="error" size={18} />{N.pdfError}</div>
        ) : (
          <div className="relative overflow-hidden rounded-md border border-border shadow-md" style={{ width, height: (width * pageH) / PAGE_W }}>
            <canvas ref={bgRef} className="absolute inset-0 size-full" aria-hidden />
            <canvas
              ref={inkRef}
              className="ink-canvas absolute inset-0 size-full"
              data-scroll={mode === "hand" || penOnly ? "on" : undefined}
              style={{ cursor: mode === "hand" ? "grab" : mode === "eraser" ? "cell" : "crosshair" }}
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={up}
              aria-label={fmt(N.page, { n: page + 1, t: total })}
              role="img"
            />
            {(strokes === null || pdfState === "loading") && (
              <div className="absolute inset-0 grid place-items-center bg-[color-mix(in_srgb,var(--surface)_60%,transparent)]">
                <span className="t-sm flex items-center gap-2"><span className="spinner" aria-hidden />{pdfState === "loading" ? N.loadingPdf : ""}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Pages */}
      <div className="flex flex-wrap items-center justify-center gap-2 pb-6">
        <button className="btn btn-soft btn-sm" onClick={() => setPage(page - 1)} disabled={page === 0}>{N.prev}</button>
        <span className="t-sm tabular-nums">{fmt(N.page, { n: page + 1, t: total })}</span>
        <button className="btn btn-soft btn-sm" onClick={() => setPage(page + 1)} disabled={page >= total - 1}>{N.next}</button>
        {nb.kind !== "pdf" && (
          <>
            <button className="btn btn-primary btn-sm" onClick={addPage}><Icon name="plus" size={16} />{N.addPage}</button>
            {total > 1 && <button className="btn btn-ghost btn-sm" onClick={removePage}>{N.deletePage}</button>}
          </>
        )}
      </div>
    </div>
  );
}
