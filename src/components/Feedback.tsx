"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { useI18n } from "@/components/Providers";
import { Icon } from "@/components/Icon";
import { callApi } from "@/lib/data";
import { trapFocus } from "@/components/Modal";

type Kind = "bug" | "idea" | "other";

/** The "report a problem" button on every student page, and its form. Messages land in the owner's inbox. */
export function Feedback() {
  const { t } = useI18n();
  const F = t.fb;
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<Kind>("bug");
  const [message, setMessage] = useState("");
  const [state, setState] = useState<"" | "sending" | "sent" | "error">("");

  const send = async () => {
    setState("sending");
    try {
      await callApi("/api/feedback", { kind, message, page: path, ua: navigator.userAgent.slice(0, 400) });
      setState("sent");
      setMessage("");
    } catch {
      setState("error");
    }
  };
  const close = () => {
    setOpen(false);
    if (state === "sent") setState("");
  };

  return (
    <>
      <button
        className="btn btn-soft btn-icon fixed bottom-24 end-4 z-30 shadow-md md:bottom-6"
        onClick={() => setOpen(true)}
        aria-label={F.button}
        title={F.button}
      >
        <Icon name="help" size={20} />
      </button>
      {open && (
        <div className="overlay" onClick={close}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="fb-title" ref={trapFocus} tabIndex={-1} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3 border-b border-border p-5">
              <div className="flex-1">
                <h3 id="fb-title" className="t-h3">{F.title}</h3>
                <p className="t-sm t-muted">{F.sub}</p>
              </div>
              <button className="btn btn-text btn-icon" onClick={close} aria-label={F.close}><Icon name="x" size={18} /></button>
            </div>
            {state === "sent" ? (
              <div className="state">
                <div className="state-icon bg-success-bg text-success"><Icon name="success" size={28} /></div>
                <p className="t-md">{F.sent}</p>
                <button className="btn btn-soft" onClick={close}>{F.close}</button>
              </div>
            ) : (
              <div className="flex flex-col gap-4 p-5">
                <div className="tabs self-start" role="radiogroup" aria-label={F.title}>
                  {(Object.keys(F.kinds) as Kind[]).map((k) => (
                    <button key={k} className="tab" role="radio" aria-checked={kind === k} onClick={() => setKind(k)}>{F.kinds[k]}</button>
                  ))}
                </div>
                <label className="field">
                  <span>{F.message}</span>
                  <textarea className="input min-h-32" value={message} maxLength={3000} placeholder={F.placeholder} onChange={(e) => setMessage(e.target.value)} autoFocus />
                </label>
                {state === "error" && <div className="alert alert-error" role="alert"><Icon name="error" size={18} />{F.error}</div>}
                <button className="btn btn-primary self-end" onClick={send} disabled={message.trim().length < 3 || state === "sending"}>
                  {state === "sending" ? <span className="spinner" aria-hidden /> : <Icon name="send" size={18} />}{F.send}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
