"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { useAuth, useI18n } from "@/components/Providers";
import { callApi } from "@/lib/data";
import { PRICES, useP } from "@/lib/dictionary-plans";
import { PLANS, effectivePlan, type PlanId } from "@/lib/limits";

/* "الباقات": what each plan includes, prices in dollars with riyals beside them, the 7-day trial and codes. */

/** A random id kept on this device, so a trial can be offered once per device as well as once per account. */
function deviceId() {
  let id = localStorage.getItem("deviceId");
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem("deviceId", id);
  }
  return id;
}

export default function PlansPage() {
  const P = useP();
  const { fmt, locale } = useI18n();
  const { profile } = useAuth();
  const [period, setPeriod] = useState<"month" | "term">("month");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState("");
  const [code, setCode] = useState("");
  const [now, setNow] = useState(0);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setNow(Date.now()), []);

  const plan = effectivePlan(profile?.plan, profile?.planUntil, now || undefined);
  const ended = !!profile && profile.plan !== "free" && plan === "free";
  const date = (ms?: number) => (ms ? new Date(ms).toLocaleDateString(locale === "ar" ? "ar-SA" : "en-GB", { day: "numeric", month: "long" }) : "");
  const discount = profile?.discount;

  const request = async (p: PlanId) => {
    setBusy(p);
    try {
      const price = p === "free" ? "" : `${period === "month" ? PRICES[p].month : PRICES[p].term} SAR / ${period}`;
      await callApi("/api/feedback", {
        kind: "other",
        message: `طلب اشتراك: ${P.names[p]} (${p}) · ${period === "month" ? "شهري" : "فصلي"} · ${price}${discount && discount.plan === p ? ` · كود ${discount.code} (${discount.percent}%)` : ""}`,
        page: "/plans",
      });
      setMsg({ ok: true, text: P.requested });
    } catch {
      setMsg({ ok: false, text: P.admin.error });
    } finally {
      setBusy("");
    }
  };

  const trial = async () => {
    setBusy("trial");
    try {
      const r = await callApi<{ until: number }>("/api/plan/trial", { deviceId: deviceId() });
      setMsg({ ok: true, text: P.trial.started.replace("{date}", date(r.until)) });
    } catch (e) {
      const m = String((e as Error).message);
      setMsg({ ok: false, text: m.includes("device") ? P.trial.device : m.includes("paid") ? P.trial.paid : P.trial.used });
    } finally {
      setBusy("");
    }
  };

  const redeem = async () => {
    if (!code.trim()) return;
    setBusy("code");
    try {
      const r = await callApi<{ kind: "grant" | "discount"; plan: PlanId; until?: number; percent?: number }>("/api/plan/redeem", { code: code.trim() });
      setMsg({
        ok: true,
        text: r.kind === "grant"
          ? P.code.granted.replace("{plan}", P.names[r.plan]).replace("{date}", r.until ? date(r.until) : "—")
          : P.code.discount.replace("{n}", String(r.percent)).replace("{plan}", P.names[r.plan]),
      });
      setCode("");
    } catch (e) {
      const m = String((e as Error).message);
      setMsg({ ok: false, text: m.includes("used up") ? P.code.usedUp : m.includes("already") ? P.code.already : P.code.invalid });
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="flex max-w-6xl flex-col gap-6">
      <PageHeader title={P.title} sub={P.sub} icon="star">
        <div className="tabs" role="radiogroup" aria-label={P.monthly}>
          <button className="tab" role="radio" aria-checked={period === "month"} onClick={() => setPeriod("month")}>{P.monthly}</button>
          <button className="tab" role="radio" aria-checked={period === "term"} onClick={() => setPeriod("term")}>{P.termly}</button>
        </div>
      </PageHeader>

      {ended && <p className="alert alert-info"><Icon name="info" size={18} />{P.ended}</p>}
      {msg && (
        <p className={`alert ${msg.ok ? "alert-success" : "alert-error"}`} role="status">
          <Icon name={msg.ok ? "success" : "error"} size={18} />{msg.text}
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {PLANS.map((p) => {
          const mine = p === plan;
          const price = p === "free" ? null : PRICES[p];
          const usd = price ? (period === "month" ? price.usdMonth : price.usdTerm) : 0;
          const sar = price ? (period === "month" ? price.month : price.term) : 0;
          const off = discount && discount.plan === p ? discount.percent : 0;
          return (
            <section key={p} className={`card flex flex-col gap-4 p-6 ${p === "premium" ? "border-primary" : ""}`} aria-label={P.names[p]}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="t-h3">{P.names[p]}</h2>
                {mine && <span className="badge badge-success">{P.current}</span>}
              </div>
              <p className="t-sm t-muted">{P.taglines[p]}</p>
              <div className="flex flex-wrap items-baseline gap-x-2">
                {price ? (
                  <>
                    <span className="t-h1 tabular-nums" dir="ltr">${off ? Math.round(usd * (100 - off)) / 100 : usd}</span>
                    <span className="t-sm t-muted">{period === "month" ? P.perMonth : P.perTerm}</span>
                    <span className="t-sm t-muted tabular-nums">({off ? Math.round(sar * (100 - off)) / 100 : sar} {P.sar})</span>
                    {off > 0 && <span className="badge badge-success">-{off}%</span>}
                  </>
                ) : (
                  <span className="t-h1">{P.free}</span>
                )}
              </div>
              {mine && profile?.planUntil && p !== "free" && <p className="t-xs t-muted">{P.until.replace("{date}", date(profile.planUntil))}</p>}
              <ul className="flex flex-1 flex-col gap-2">
                {P.features(p).map((f) => (
                  <li key={f} className="t-sm flex items-start gap-2"><Icon name="done" size={16} className="mt-1 shrink-0 text-success" />{f}</li>
                ))}
              </ul>
              {p !== "free" && !mine && (
                <button className={`btn ${p === "premium" ? "btn-primary" : "btn-soft"}`} disabled={busy === p} onClick={() => request(p)}>
                  {P.choose}
                </button>
              )}
            </section>
          );
        })}
      </div>
      <p className="t-xs t-muted">{P.payNote}</p>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="card flex flex-col gap-3 p-6">
          <h2 className="t-h3 flex items-center gap-2"><Icon name="award" size={20} className="text-primary" />{P.trial.title}</h2>
          <p className="t-sm t-muted">{P.trial.body}</p>
          {profile?.trialUsed ? (
            <p className="t-sm t-muted">{P.trial.used}</p>
          ) : (
            <button className="btn btn-primary self-start" disabled={busy === "trial" || plan !== "free"} onClick={trial}>{P.trial.start}</button>
          )}
        </section>
        <section className="card flex flex-col gap-3 p-6">
          <h2 className="t-h3 flex items-center gap-2"><Icon name="star" size={20} className="text-primary" />{P.code.title}</h2>
          {discount && <p className="badge badge-success self-start">{P.code.saved.replace("{n}", String(discount.percent)).replace("{plan}", P.names[discount.plan])}</p>}
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void redeem(); }}>
            <input className="input flex-1 uppercase" dir="ltr" value={code} onChange={(e) => setCode(e.target.value)} placeholder={P.code.ph} aria-label={P.code.ph} maxLength={32} />
            <button className="btn btn-soft" disabled={busy === "code" || !code.trim()}>{P.code.apply}</button>
          </form>
        </section>
      </div>

      <p className="t-sm t-muted">{P.unitsHelp}</p>
      <p className="sr-only">{fmt(P.usage.plan, { plan: P.names[plan] })}</p>
    </div>
  );
}
