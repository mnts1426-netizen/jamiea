"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth, useI18n, useTheme } from "@/components/Providers";
import { PRESETS, useAppearance, type PresetKey } from "@/components/Appearance";
import { Icon, type IconName } from "@/components/Icon";
import { trapFocus } from "@/components/Modal";

const STEPS = 4;
const LOOKS: PresetKey[] = ["default", "future", "calm", "paper"];

/** The first-run welcome: what the platform does, the student's university (optional), a look, and a first step.
    Shown once per account; "done" is kept in users/{uid}/prefs/onboarding and in this browser. */
export function Onboarding() {
  const { user, profile } = useAuth();
  const { t, fmt } = useI18n();
  const { setChoice } = useTheme();
  const look = useAppearance();
  const O = t.onb;
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!user) return;
    const key = `onboarded:${user.uid}`;
    if (localStorage.getItem(key)) return;
    let live = true;
    getDoc(doc(db(), "users", user.uid, "prefs", "onboarding"))
      .then((snap) => {
        if (!live) return;
        if (snap.exists()) localStorage.setItem(key, "1");
        else setOpen(true);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [user]);

  const finish = () => {
    setOpen(false);
    if (!user) return;
    localStorage.setItem(`onboarded:${user.uid}`, "1");
    void setDoc(doc(db(), "users", user.uid, "prefs", "onboarding"), { done: true, at: Date.now() }).catch(() => {});
  };

  if (!open) return null;
  const name = (profile?.name || "").split(" ")[0];
  const pickLook = (k: PresetKey) => {
    look.update(PRESETS[k].look);
    if (PRESETS[k].theme) setChoice(PRESETS[k].theme);
  };
  const onLook = (k: PresetKey) => Object.entries(PRESETS[k].look).every(([f, v]) => (look as unknown as Record<string, unknown>)[f] === v);

  return (
    <div className="overlay">
      <div className="modal flex max-h-[90dvh] flex-col !max-w-lg" role="dialog" aria-modal="true" aria-labelledby="onb-title" ref={trapFocus} tabIndex={-1}>
        <div className="flex items-center gap-3 px-5 pt-5">
          <div className="flex flex-1 gap-1.5" aria-label={fmt(O.step, { n: step + 1, t: STEPS })}>
            {[...Array(STEPS)].map((_, i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-primary" : "bg-border"}`} />)}
          </div>
          <button className="btn btn-text btn-sm" onClick={finish}>{O.skip}</button>
        </div>

        <div className="flex flex-col gap-4 overflow-y-auto p-5">
          {step === 0 && (
            <>
              <div className="grid size-14 place-items-center rounded-lg bg-primary-soft text-primary"><Icon name="sparkle" size={28} /></div>
              <h2 id="onb-title" className="t-h2">{fmt(O.welcomeTitle, { name: name || "" }).replace(/\s+!/, "!")}</h2>
              <p className="t-md t-muted">{O.welcomeSub}</p>
              <ul className="flex flex-col gap-2">
                {O.welcomeList.map((x) => <li key={x} className="t-md flex items-start gap-2"><Icon name="done" size={18} className="mt-1 shrink-0 text-success" />{x}</li>)}
              </ul>
            </>
          )}
          {step === 1 && (
            <>
              <h2 id="onb-title" className="t-h2">{O.uniTitle}</h2>
              <p className="t-md t-muted">{O.uniSub}</p>
              <label className="field"><span>{t.look.university}</span>
                <input className="input" value={look.university} maxLength={80} placeholder={t.look.uniPlaceholder} onChange={(e) => look.update({ university: e.target.value })} />
              </label>
              <label className="field"><span>{t.look.college}</span>
                <input className="input" value={look.college} maxLength={80} placeholder={t.look.collegePlaceholder} onChange={(e) => look.update({ college: e.target.value })} />
              </label>
            </>
          )}
          {step === 2 && (
            <>
              <h2 id="onb-title" className="t-h2">{O.lookTitle}</h2>
              <p className="t-md t-muted">{O.lookSub}</p>
              <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-labelledby="onb-title">
                {LOOKS.map((k) => (
                  <button key={k} role="radio" aria-checked={onLook(k)} onClick={() => pickLook(k)}
                    className={`card flex flex-col items-start gap-2 p-3 text-start ${onLook(k) ? "ring-2 ring-primary" : ""}`}>
                    <div className={`swatch swatch-${k} flex h-12 w-full items-end rounded-md border border-border p-1.5`} aria-hidden>
                      <div className="swatch-card flex h-full flex-1 items-end p-1"><div className="swatch-acc h-2.5 w-1/2" /></div>
                    </div>
                    <span className="t-sm font-semibold">{t.look.preset[k]}</span>
                  </button>
                ))}
              </div>
            </>
          )}
          {step === 3 && (
            <>
              <h2 id="onb-title" className="t-h2">{O.startTitle}</h2>
              <p className="t-md t-muted">{O.startSub}</p>
              {([
                ["/subjects", "book", O.startSubjects, O.startSubjectsSub],
                ["/focus", "clock", O.startFocus, O.startFocusSub],
                ["/schedule", "calendar", O.startSchedule, O.startScheduleSub],
              ] as [string, IconName, string, string][]).map(([href, icon, title, sub]) => (
                <Link key={href} href={href} onClick={finish} className="card flex items-center gap-3 p-4 hover:bg-surface-2">
                  <span className="grid size-10 shrink-0 place-items-center rounded-md bg-primary-soft text-primary"><Icon name={icon} size={20} /></span>
                  <span className="flex-1"><span className="t-md block font-semibold">{title}</span><span className="t-sm t-muted">{sub}</span></span>
                  <Icon name="chevronLeft" size={18} className="t-muted rtl:block ltr:rotate-180" />
                </Link>
              ))}
            </>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-border p-5">
          <button className="btn btn-ghost" onClick={() => setStep(step - 1)} disabled={step === 0}>{O.back}</button>
          {step < STEPS - 1 ? (
            <button className="btn btn-primary" onClick={() => setStep(step + 1)}>{O.next}</button>
          ) : (
            <button className="btn btn-primary" onClick={finish}>{O.done}</button>
          )}
        </div>
      </div>
    </div>
  );
}
