"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/components/Providers";
import { Icon, type IconName } from "@/components/Icon";
import { Bar, Empty, PageHeader, Section, Stat } from "@/components/ui";
import { addItem, removeItem, useCol } from "@/lib/data";
import { dayKey, daysBetween } from "@/lib/study";
import { useX } from "@/lib/dictionary-extra";

type Cat = "food" | "transport" | "books" | "housing" | "fun" | "other";
type Expense = { id: string; amount: number; cat: Cat; note: string; day: string };
const CATS: { key: Cat; icon: IconName }[] = [
  { key: "food", icon: "flame" },
  { key: "transport", icon: "map" },
  { key: "books", icon: "book" },
  { key: "housing", icon: "home" },
  { key: "fun", icon: "star" },
  { key: "other", icon: "more" },
];

/** The next pay day: the chosen day of this month if it is still ahead, else of next month. */
function nextPay(day: number) {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth(), Math.min(day, 28));
  if (dayKey(d) <= dayKey(now)) d.setMonth(d.getMonth() + 1);
  return dayKey(d);
}

export default function BudgetPage() {
  const x = useX();
  const { t } = useI18n();
  const expenses = useCol<Expense>("expenses").items;
  const [cfg, setCfg] = useState({ monthly: 1000, payDay: 27 });
  const [form, setForm] = useState({ amount: "", cat: "food" as Cat, note: "" });
  const today = dayKey();

  useEffect(() => {
    try {
      const c = JSON.parse(localStorage.getItem("budget") ?? "null");
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (c) setCfg(c);
    } catch {}
  }, []);
  const saveCfg = (c: typeof cfg) => {
    setCfg(c);
    localStorage.setItem("budget", JSON.stringify(c));
  };

  // The budget period runs from the last pay day to the next one.
  const next = nextPay(cfg.payDay);
  const startD = new Date(`${next}T12:00:00`);
  startD.setMonth(startD.getMonth() - 1);
  const start = dayKey(startD);
  const inPeriod = expenses.filter((e) => e.day >= start && e.day < next);
  const spent = inPeriod.reduce((n, e) => n + e.amount, 0);
  const left = cfg.monthly - spent;
  const daysLeft = Math.max(1, daysBetween(today, next));
  const perDay = left / daysLeft;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={x.nav.budget} sub={x.budget.sub} icon="wallet" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={x.budget.spent} value={`${spent.toFixed(0)} ${x.budget.cur}`} />
        <Stat label={x.budget.left} value={`${left.toFixed(0)} ${x.budget.cur}`} tone={left < 0 ? "bad" : left < cfg.monthly * 0.2 ? "warm" : "ok"} />
        <Stat label={x.budget.perDay} value={`${Math.max(0, perDay).toFixed(0)} ${x.budget.cur}`} hint={x.budget.perDayHint} />
        <Stat label={x.budget.payIn} value={daysBetween(today, next)} hint={x.budget.days} tone="warm" />
      </div>
      <Bar value={spent} max={cfg.monthly} tone={left < 0 ? "bad" : "acc"} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
        <div className="flex flex-col gap-4">
          <form
            className="card flex flex-wrap items-end gap-3 p-5"
            onSubmit={async (e) => {
              e.preventDefault();
              const amount = Number(form.amount);
              if (!(amount > 0)) return;
              await addItem("expenses", { amount, cat: form.cat, note: form.note.trim(), day: today });
              setForm({ ...form, amount: "", note: "" });
            }}
          >
            <label className="field w-32">
              <span className="field-label">{x.budget.amount}</span>
              <input className="input" type="number" inputMode="decimal" min={0} step="0.5" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
            </label>
            <label className="field">
              <span className="field-label">{x.budget.cat}</span>
              <select className="input" value={form.cat} onChange={(e) => setForm({ ...form, cat: e.target.value as Cat })}>
                {CATS.map((c) => (
                  <option key={c.key} value={c.key}>
                    {x.budget.cats[c.key]}
                  </option>
                ))}
              </select>
            </label>
            <label className="field min-w-40 flex-1">
              <span className="field-label">{x.budget.note}</span>
              <input className="input" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
            </label>
            <button className="btn btn-primary">
              <Icon name="plus" size={18} /> {x.budget.add}
            </button>
          </form>
          {inPeriod.length === 0 ? (
            <Empty icon="wallet" title={x.budget.none} />
          ) : (
            <div className="flex flex-col gap-2">
              {[...inPeriod]
                .sort((a, b) => b.day.localeCompare(a.day))
                .map((e) => (
                  <div key={e.id} className="card flex min-h-14 items-center gap-3 !rounded-2xl px-4">
                    <span className="flex size-9 items-center justify-center rounded-xl bg-acc-soft text-acc">
                      <Icon name={CATS.find((c) => c.key === e.cat)?.icon ?? "more"} size={18} />
                    </span>
                    <div className="flex flex-1 flex-col">
                      <span className="font-medium">{e.note || x.budget.cats[e.cat]}</span>
                      <span className="t-xs text-mute">{e.day}</span>
                    </div>
                    <strong>
                      {e.amount} {x.budget.cur}
                    </strong>
                    <button className="text-mute hover:text-bad" onClick={() => removeItem("expenses", e.id)} aria-label={t.delete}>
                      <Icon name="trash" size={16} />
                    </button>
                  </div>
                ))}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-6">
          <Section title={x.budget.byCat} icon="chart">
            <div className="card flex flex-col gap-3 p-5">
              {CATS.map((c) => {
                const v = inPeriod.filter((e) => e.cat === c.key).reduce((n, e) => n + e.amount, 0);
                return v ? (
                  <div key={c.key} className="flex flex-col gap-1">
                    <div className="flex justify-between t-sm">
                      <span>{x.budget.cats[c.key]}</span>
                      <span className="text-mute">
                        {v.toFixed(0)} {x.budget.cur}
                      </span>
                    </div>
                    <Bar value={v} max={spent} />
                  </div>
                ) : null;
              })}
              {!spent && <p className="t-sm text-mute">{x.budget.none}</p>}
            </div>
          </Section>
          <Section title={x.budget.settings} icon="settings">
            <div className="card flex flex-col gap-3 p-5">
              <label className="field">
                <span className="field-label">{x.budget.monthly}</span>
                <input className="input" type="number" min={0} value={cfg.monthly} onChange={(e) => saveCfg({ ...cfg, monthly: Number(e.target.value) })} />
              </label>
              <label className="field">
                <span className="field-label">{x.budget.payDay}</span>
                <input className="input" type="number" min={1} max={28} value={cfg.payDay} onChange={(e) => saveCfg({ ...cfg, payDay: Math.min(28, Math.max(1, Number(e.target.value))) })} />
              </label>
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}
