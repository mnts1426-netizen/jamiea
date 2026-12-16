"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/components/Providers";
import { Icon } from "@/components/Icon";
import { Markdown } from "@/components/Markdown";
import { Empty, PageHeader, Tabs } from "@/components/ui";
import { callAI } from "@/lib/data";
import { apa, mla, plain, type Source, type SourceKind } from "@/lib/cite";
import { useX } from "@/lib/dictionary-extra";

type Tab = "cite" | "improve" | "outline";

export default function WritingPage() {
  const x = useX();
  const [tab, setTab] = useState<Tab>("cite");
  return (
    <div className="flex max-w-5xl flex-col gap-6">
      <PageHeader title={x.nav.writing} sub={x.writing.sub} icon="edit" />
      <Tabs
        tabs={[
          { key: "cite", label: x.writing.citeTab, icon: "library" },
          { key: "improve", label: x.writing.improveTab, icon: "sparkle" },
          { key: "outline", label: x.writing.outlineTab, icon: "note" },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === "cite" && <Citations />}
      {tab === "improve" && <Improve />}
      {tab === "outline" && <Outline />}
    </div>
  );
}

const EMPTY: Source = { kind: "book", authors: "", year: "", title: "", container: "" };

function Citations() {
  const x = useX();
  const { t } = useI18n();
  const [style, setStyle] = useState<"apa" | "mla">("apa");
  const [src, setSrc] = useState<Source>(EMPTY);
  const [list, setList] = useState<Source[]>([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setList(JSON.parse(localStorage.getItem("references") ?? "[]"));
    } catch {}
  }, []);
  const save = (l: Source[]) => {
    setList(l);
    localStorage.setItem("references", JSON.stringify(l));
  };
  const fmt = style === "apa" ? apa : mla;
  const sorted = [...list].sort((a, b) => plain(fmt(a)).localeCompare(plain(fmt(b))));
  const field = (k: keyof Source, label: string, opts: { ltr?: boolean; type?: string; area?: boolean } = {}) => (
    <label className="field">
      <span className="field-label">{label}</span>
      {opts.area ? (
        <textarea className="input min-h-20 py-2" dir="ltr" value={src[k] ?? ""} onChange={(e) => setSrc({ ...src, [k]: e.target.value })} />
      ) : (
        <input className="input" dir={opts.ltr ? "ltr" : "auto"} type={opts.type ?? "text"} value={src[k] ?? ""} onChange={(e) => setSrc({ ...src, [k]: e.target.value })} />
      )}
    </label>
  );

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <form
        className="card flex flex-col gap-3 p-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (!src.title.trim()) return;
          save([...list, src]);
          setSrc({ ...EMPTY, kind: src.kind });
        }}
      >
        <div className="flex flex-wrap gap-2">
          {(["book", "article", "website"] as SourceKind[]).map((k) => (
            <button type="button" key={k} onClick={() => setSrc({ ...src, kind: k })} className={`rounded-full px-3 py-1.5 text-sm ${src.kind === k ? "bg-acc text-acc-ink" : "border border-line"}`}>
              {x.writing.kinds[k]}
            </button>
          ))}
        </div>
        {field("authors", x.writing.authors, { area: true })}
        <span className="-mt-2 field-hint">{x.writing.authorsHint}</span>
        <div className="grid grid-cols-2 gap-3">
          {field("year", x.writing.year, { ltr: true })}
          {src.kind === "website" && field("accessed", x.writing.accessed, { type: "date" })}
        </div>
        {field("title", x.writing.title)}
        {field("container", src.kind === "book" ? x.writing.publisher : src.kind === "article" ? x.writing.journal : x.writing.site)}
        {src.kind === "article" && (
          <div className="grid grid-cols-3 gap-3">
            {field("volume", x.writing.volume, { ltr: true })}
            {field("issue", x.writing.issue, { ltr: true })}
            {field("pages", x.writing.pages, { ltr: true })}
          </div>
        )}
        {src.kind !== "book" && field("url", x.writing.url, { ltr: true })}
        <div className="rounded-xl bg-bg p-3 text-sm" dir="ltr">
          <Markdown>{src.title ? fmt(src) : "…"}</Markdown>
        </div>
        <button className="btn btn-primary self-start">
          <Icon name="plus" size={18} /> {x.writing.addRef}
        </button>
      </form>

      <div className="card flex flex-col gap-3 p-5">
        <div className="flex flex-wrap items-center gap-2">
          <strong className="flex-1">{x.writing.refList}</strong>
          {(["apa", "mla"] as const).map((s) => (
            <button key={s} onClick={() => setStyle(s)} className={`rounded-full px-3 py-1.5 text-sm ${style === s ? "bg-acc text-acc-ink" : "border border-line"}`}>
              {s === "apa" ? "APA 7" : "MLA 9"}
            </button>
          ))}
        </div>
        {sorted.length === 0 ? (
          <Empty icon="library" title={x.writing.noRefs} sub={x.writing.noRefsSub} />
        ) : (
          <>
            <ol className="flex flex-col gap-2" dir="ltr">
              {sorted.map((r, i) => (
                <li key={i} className="flex items-start gap-2 rounded-xl border border-line p-3 text-sm">
                  <div className="flex-1 [&_p]:m-0" style={{ textIndent: "-1.5em", paddingLeft: "1.5em" }}>
                    <Markdown>{fmt(r)}</Markdown>
                  </div>
                  <button className="text-mute hover:text-bad" onClick={() => save(list.filter((y) => y !== r))} aria-label={t.delete}>
                    <Icon name="x" size={16} />
                  </button>
                </li>
              ))}
            </ol>
            <button
              className="btn btn-soft self-start"
              onClick={() => {
                void navigator.clipboard.writeText(sorted.map((r) => plain(fmt(r))).join("\n"));
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
            >
              <Icon name={copied ? "done" : "copy"} size={16} /> {copied ? x.writing.copied : x.writing.copyAll}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function Improve() {
  const x = useX();
  const { t, locale } = useI18n();
  const [text, setText] = useState("");
  const [out, setOut] = useState("");
  const [busy, setBusy] = useState("");
  const run = async (mode: "proofread" | "paraphrase" | "simplify") => {
    setBusy(mode);
    try {
      setOut((await callAI<{ text: string }>("write", { mode, text, locale })).text);
    } catch {
      setOut(t.aiError);
    } finally {
      setBusy("");
    }
  };
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="card flex flex-col gap-3 p-5">
        <textarea className="input min-h-72 py-3 leading-7" dir="auto" value={text} onChange={(e) => setText(e.target.value)} placeholder={x.writing.pastePh} aria-label={x.writing.pastePh} maxLength={12000} />
        <div className="flex flex-wrap gap-2">
          {(["proofread", "paraphrase", "simplify"] as const).map((m) => (
            <button key={m} className="btn btn-soft btn-sm" disabled={text.trim().length < 3 || !!busy} onClick={() => run(m)}>
              {busy === m ? t.working : x.writing.modes[m]}
            </button>
          ))}
        </div>
        <p className="t-xs text-mute">{x.writing.honesty}</p>
      </div>
      <div className="card flex flex-col gap-3 p-5">
        {out ? (
          <>
            <div dir="auto">
              <Markdown>{out}</Markdown>
            </div>
            <button className="btn btn-ghost btn-sm self-start" onClick={() => navigator.clipboard.writeText(out)}>
              <Icon name="copy" size={16} /> {x.writing.copy}
            </button>
          </>
        ) : (
          <Empty icon="sparkle" title={x.writing.resultHere} />
        )}
      </div>
    </div>
  );
}

function Outline() {
  const x = useX();
  const { t, locale } = useI18n();
  const [text, setText] = useState("");
  const [out, setOut] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex flex-col gap-4">
      <form
        className="card flex flex-col gap-3 p-5"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          try {
            setOut((await callAI<{ text: string }>("write", { mode: "outline", text, locale })).text);
          } catch {
            setOut(t.aiError);
          } finally {
            setBusy(false);
          }
        }}
      >
        <textarea className="input min-h-28 py-3" dir="auto" value={text} onChange={(e) => setText(e.target.value)} placeholder={x.writing.topicPh} aria-label={x.writing.topicPh} />
        <button className="btn btn-primary self-start" disabled={text.trim().length < 3 || busy}>
          <Icon name="sparkle" size={18} /> {busy ? t.working : x.writing.makeOutline}
        </button>
      </form>
      {out && (
        <div className="card p-5">
          <Markdown>{out}</Markdown>
        </div>
      )}
    </div>
  );
}
