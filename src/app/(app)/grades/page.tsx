"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/components/Providers";
import { Icon } from "@/components/Icon";
import { Bar, Empty, PageHeader, Stat, Tabs } from "@/components/ui";
import { updateItem, useCol, type GradeItem, type Subject } from "@/lib/data";
import { DEFAULT_DEPRIVATION, dayKey, defaultTable, gpa, gradeProgress, letterOf, minPercentOf, neededFor, type GradeRow, type Scale } from "@/lib/study";
import { useX } from "@/lib/dictionary-extra";

const DEFAULT_ITEMS = (x: ReturnType<typeof useX>): GradeItem[] => [
  { name: x.grades.mid, weight: 30, max: 30 },
  { name: x.grades.work, weight: 20, max: 20 },
  { name: x.grades.final, weight: 50, max: 50 },
];

export default function GradesPage() {
  const x = useX();
  const subjects = useCol<Subject>("subjects").items;
  const [tab, setTab] = useState<"gpa" | "attendance">("gpa");
  const [scale, setScale] = useState<Scale>(5);
  const [prev, setPrev] = useState({ gpa: 0, hours: 0 });
  const [table, setTable] = useState<GradeRow[]>(defaultTable(5));
  const [limit, setLimit] = useState(DEFAULT_DEPRIVATION);
  const [editTable, setEditTable] = useState(false);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    const sc: Scale = localStorage.getItem("gpaScale") === "4" ? 4 : 5;
    setScale(sc);
    try {
      const p = JSON.parse(localStorage.getItem("gpaPrev") ?? "null");
      if (p) setPrev(p);
      const tb = JSON.parse(localStorage.getItem(`gradeTable${sc}`) ?? "null");
      setTable(Array.isArray(tb) && tb.length ? tb : defaultTable(sc));
    } catch {}
    const lim = Number(localStorage.getItem("absenceLimit"));
    if (lim > 0 && lim < 1) setLimit(lim);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);
  const savePrev = (p: typeof prev) => {
    setPrev(p);
    localStorage.setItem("gpaPrev", JSON.stringify(p));
  };

  const saveTable = (tb: GradeRow[], sc = scale) => {
    setTable(tb);
    localStorage.setItem(`gradeTable${sc}`, JSON.stringify(tb));
  };
  const switchScale = (sc: Scale) => {
    setScale(sc);
    localStorage.setItem("gpaScale", String(sc));
    try {
      const tb = JSON.parse(localStorage.getItem(`gradeTable${sc}`) ?? "null");
      setTable(Array.isArray(tb) && tb.length ? tb : defaultTable(sc));
    } catch {
      setTable(defaultTable(sc));
    }
  };

  const courses = subjects
    .filter((s) => (s.credits ?? 0) > 0)
    .map((s) => {
      const items = s.grades ?? [];
      const g = gradeProgress(items);
      const complete = items.length > 0 && g.left === 0;
      return { credits: s.credits ?? 0, letter: complete ? letterOf(g.earned, table) : (s.target ?? table[2]?.letter ?? "") };
    });
  const result = gpa(courses, table, prev.hours > 0 ? prev : undefined);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={x.nav.grades} sub={x.grades.sub} icon="chart" />
      <Tabs
        tabs={[
          { key: "gpa", label: x.grades.gpaTab, icon: "chart" },
          { key: "attendance", label: x.grades.attTab, icon: "user" },
        ]}
        value={tab}
        onChange={setTab}
      />
      {subjects.length === 0 && <Empty icon="book" title={x.grades.noSubjects} />}

      {tab === "gpa" && subjects.length > 0 && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label={x.grades.termGpa} value={result.hours ? result.term.toFixed(2) : "—"} hint={`${x.grades.of} ${scale}`} />
            <Stat label={x.grades.totalGpa} value={result.allHours ? result.total.toFixed(2) : "—"} hint={`${result.allHours} ${x.grades.hours}`} tone="ok" />
            <label className="card flex flex-col gap-1 p-5">
              <span className="t-sm text-mute">{x.grades.prevGpa}</span>
              <input className="input" type="number" step="0.01" min={0} max={scale} value={prev.gpa || ""} onChange={(e) => savePrev({ ...prev, gpa: Number(e.target.value) })} />
            </label>
            <label className="card flex flex-col gap-1 p-5">
              <span className="t-sm text-mute">{x.grades.prevHours}</span>
              <input className="input" type="number" min={0} value={prev.hours || ""} onChange={(e) => savePrev({ ...prev, hours: Number(e.target.value) })} />
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-2 t-sm">
            <span className="text-mute">{x.grades.scale}:</span>
            {([5, 4] as Scale[]).map((sc) => (
              <button
                key={sc}
                className={`rounded-full px-3 py-1.5 ${scale === sc ? "bg-acc text-acc-ink" : "border border-line"}`}
                onClick={() => switchScale(sc)}
              >
                {x.grades.outOf.replace("{n}", String(sc))}
              </button>
            ))}
            <button className="btn btn-text btn-sm" onClick={() => setEditTable(!editTable)}>
              <Icon name="edit" size={16} /> {x.grades.editTable}
            </button>
          </div>
          <p className="-mt-3 t-xs text-mute">{x.grades.expectedHint}</p>
          {editTable && (
            <div className="card flex flex-col gap-3 p-5">
              <p className="t-sm text-mute">{x.grades.tableHint}</p>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-9">
                {table.map((r, i) => (
                  <div key={i} className="flex flex-col gap-1 rounded-xl border border-line p-2">
                    <input className="input !min-h-8 text-center font-bold" value={r.letter} onChange={(e) => saveTable(table.map((y, j) => (j === i ? { ...y, letter: e.target.value } : y)))} aria-label={x.grades.letter} />
                    <label className="t-xs text-mute">
                      {x.grades.fromPct}
                      <input className="input !min-h-8" type="number" value={r.min} onChange={(e) => saveTable(table.map((y, j) => (j === i ? { ...y, min: Number(e.target.value) } : y)))} />
                    </label>
                    <label className="t-xs text-mute">
                      {x.grades.points}
                      <input className="input !min-h-8" type="number" step="0.25" value={r.points} onChange={(e) => saveTable(table.map((y, j) => (j === i ? { ...y, points: Number(e.target.value) } : y)))} />
                    </label>
                  </div>
                ))}
              </div>
              <button className="btn btn-ghost btn-sm self-start" onClick={() => saveTable(defaultTable(scale))}>
                {x.grades.resetTable}
              </button>
            </div>
          )}
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {subjects.map((s) => (
              <SubjectGrades key={s.id} s={s} table={table} />
            ))}
          </div>
        </>
      )}

      {tab === "attendance" && subjects.length > 0 && (
        <>
          <label className="flex flex-wrap items-center gap-2 t-sm">
            {x.att.limit}
            <input
              className="input !min-h-9 w-20"
              type="number"
              min={1}
              max={90}
              value={Math.round(limit * 100)}
              onChange={(e) => {
                const v = Number(e.target.value) / 100;
                if (v > 0 && v < 1) {
                  setLimit(v);
                  localStorage.setItem("absenceLimit", String(v));
                }
              }}
            />
            %
            <span className="t-xs text-mute">{x.att.limitHint}</span>
          </label>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {subjects.map((s) => (
              <Attendance key={s.id} s={s} limit={limit} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function SubjectGrades({ s, table }: { s: Subject; table: GradeRow[] }) {
  const x = useX();
  const { t } = useI18n();
  const items = s.grades?.length ? s.grades : null;
  const g = gradeProgress(items ?? []);
  const target = s.target ?? table[2]?.letter ?? "";
  const need = neededFor(minPercentOf(target, table), g.earned, g.left);
  const set = (grades: GradeItem[]) => updateItem("subjects", s.id, { grades });

  return (
    <div className="card flex flex-col gap-4 p-5">
      <div className="flex flex-wrap items-center gap-3">
        <strong className="t-lg flex-1">{s.name}</strong>
        <label className="flex items-center gap-2 t-sm">
          {x.grades.credits}
          <input
            className="input !min-h-9 w-16"
            type="number"
            min={0}
            max={12}
            value={s.credits ?? ""}
            onChange={(e) => updateItem("subjects", s.id, { credits: Number(e.target.value) })}
          />
        </label>
      </div>
      {!items ? (
        <button className="btn btn-soft self-start" onClick={() => set(DEFAULT_ITEMS(x))}>
          <Icon name="plus" size={16} /> {x.grades.start}
        </button>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-mute">
                <tr className="text-start">
                  <th className="p-1 text-start font-medium">{x.grades.item}</th>
                  <th className="p-1 font-medium">{x.grades.weight}</th>
                  <th className="p-1 font-medium">{x.grades.score}</th>
                  <th className="p-1 font-medium">{x.grades.max}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {items.map((it, i) => {
                  const edit = (patch: Partial<GradeItem>) => set(items.map((y, j) => (j === i ? { ...y, ...patch } : y)));
                  return (
                    <tr key={i}>
                      <td className="p-1">
                        <input className="input !min-h-9" value={it.name} onChange={(e) => edit({ name: e.target.value })} aria-label={x.grades.item} />
                      </td>
                      <td className="p-1">
                        <input className="input !min-h-9 w-16" type="number" value={it.weight} onChange={(e) => edit({ weight: Number(e.target.value) })} aria-label={x.grades.weight} />
                      </td>
                      <td className="p-1">
                        <input
                          className="input !min-h-9 w-16"
                          type="number"
                          value={it.score ?? ""}
                          placeholder="—"
                          onChange={(e) => edit({ score: e.target.value === "" ? undefined : Number(e.target.value) })}
                          aria-label={x.grades.score}
                        />
                      </td>
                      <td className="p-1">
                        <input className="input !min-h-9 w-16" type="number" value={it.max} onChange={(e) => edit({ max: Number(e.target.value) })} aria-label={x.grades.max} />
                      </td>
                      <td className="p-1">
                        <button className="text-mute hover:text-bad" onClick={() => set(items.filter((_, j) => j !== i))} aria-label={t.delete}>
                          <Icon name="x" size={16} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <button className="btn btn-text btn-sm self-start" onClick={() => set([...items, { name: "", weight: 10, max: 10 }])}>
            <Icon name="plus" size={16} /> {x.grades.addItem}
          </button>
          <div className="flex flex-col gap-2">
            <div className="flex justify-between t-sm">
              <span>{x.grades.soFar.replace("{e}", g.earned.toFixed(1)).replace("{d}", String(g.done))}</span>
              {g.left === 0 && <strong className="text-acc">{letterOf(g.earned, table)}</strong>}
            </div>
            <Bar value={g.earned} max={g.totalWeight || 100} />
            {g.totalWeight !== 100 && <span className="t-xs text-warm">{x.grades.weightWarn.replace("{n}", String(g.totalWeight))}</span>}
          </div>
          {g.left > 0 && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl bg-bg p-3 t-sm">
              <span>{x.grades.target}</span>
              <select className="input !min-h-9 w-20" value={target} onChange={(e) => updateItem("subjects", s.id, { target: e.target.value })}>
                {[...table].sort((a, b) => b.min - a.min).slice(0, -1).map((l) => (
                  <option key={l.letter}>{l.letter}</option>
                ))}
              </select>
              <span className={need !== null && need > 100 ? "text-bad" : need !== null && need <= 0 ? "text-ok" : ""}>
                {need === null ? "" : need > 100 ? x.grades.impossible : need <= 0 ? x.grades.secured : x.grades.need.replace("{n}", Math.ceil(need).toString()).replace("{w}", String(g.left))}
              </span>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function Attendance({ s, limit }: { s: Subject; limit: number }) {
  const x = useX();
  const total = s.totalLectures ?? (s.credits ? s.credits * 15 : 45);
  const abs = s.absences ?? [];
  const pct = total ? abs.length / total : 0;
  const allowed = Math.floor(total * limit) - (Math.floor(total * limit) === total * limit ? 1 : 0);
  const left = Math.max(0, allowed - abs.length);
  const tone = pct >= limit ? "bad" : pct >= 0.15 ? "warm" : "ok";

  return (
    <div className="card flex flex-col gap-3 p-5">
      <div className="flex items-center gap-2">
        <strong className="flex-1">{s.name}</strong>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${tone === "bad" ? "bg-bad-soft text-bad" : tone === "warm" ? "bg-warm-soft text-warm" : "bg-ok-soft text-ok"}`}>
          {Math.round(pct * 100)}%
        </span>
      </div>
      <Bar value={pct * 100} max={limit * 100} tone={tone} />
      <p className={`t-sm ${tone === "bad" ? "font-bold text-bad" : "text-mute"}`}>
        {pct >= limit ? x.att.deprived : x.att.left.replace("{n}", String(left))}
      </p>
      <div className="flex items-center gap-2">
        <button className="btn btn-soft btn-sm flex-1" onClick={() => updateItem("subjects", s.id, { absences: [...abs, dayKey()] })}>
          <Icon name="plus" size={16} /> {x.att.add}
        </button>
        <button className="btn btn-ghost btn-sm" disabled={!abs.length} onClick={() => updateItem("subjects", s.id, { absences: abs.slice(0, -1) })}>
          {x.att.undo}
        </button>
      </div>
      <label className="flex items-center gap-2 t-xs text-mute">
        {x.att.total}
        <input className="input !min-h-8 w-16" type="number" min={1} value={total} onChange={(e) => updateItem("subjects", s.id, { totalLectures: Number(e.target.value) })} />
      </label>
      {abs.length > 0 && <p className="t-xs text-mute">{x.att.dates}: {abs.slice(-6).join("، ")}</p>}
    </div>
  );
}
