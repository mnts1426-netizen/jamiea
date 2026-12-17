"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { useM } from "@/lib/dictionary-mobile";
import { chromeIntent, inAppBrowser, isAndroid, isIOS, isStandalone, oldBrowser } from "@/lib/device";

/* Notes that depend on the phone or browser. Each one shows only where it applies. */

/** Shown when the site was opened inside Instagram, TikTok, Snapchat and the like, where Google sign-in fails. */
export function InAppBrowserNotice() {
  const m = useM().inApp;
  const [app, setApp] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setApp(inAppBrowser()), []);
  if (!app) return null;
  const href = typeof window === "undefined" ? "" : window.location.href;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(href);
    } catch {
      window.prompt("", href);
    }
    setCopied(true);
  };
  return (
    <div role="alert" className="alert alert-warning m-3 sm:mx-auto sm:max-w-xl">
      <Icon name="alert" size={20} />
      <div className="flex flex-col gap-2">
        <strong>{m.title.replace("{app}", app === "app" ? m.app : app)}</strong>
        <span>{m.body}</span>
        {isIOS() && <span className="t-xs">{m.ios}</span>}
        <div className="flex flex-wrap gap-2">
          {isAndroid() && (
            <a className="btn btn-primary btn-sm" href={chromeIntent(href)}>
              <Icon name="globe" size={16} />
              {m.android}
            </a>
          )}
          <button className="btn btn-soft btn-sm" onClick={copy}>
            <Icon name="copy" size={16} />
            {copied ? m.copied : m.copy}
          </button>
        </div>
      </div>
    </div>
  );
}

/** A one-time note for browsers too old for the design (Safari before 16.4, Chrome before 111). */
export function OldBrowserNotice() {
  const m = useM().old;
  const [show, setShow] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setShow(oldBrowser() && localStorage.getItem("oldBrowserSeen") !== "1");
  }, []);
  if (!show) return null;
  return (
    <div role="alert" className="old-browser alert alert-warning m-3">
      <Icon name="info" size={20} />
      <div className="flex flex-1 flex-col gap-1">
        <strong>{m.title}</strong>
        <span>{m.body}</span>
      </div>
      <button
        className="btn btn-ghost btn-sm self-start"
        onClick={() => {
          localStorage.setItem("oldBrowserSeen", "1");
          setShow(false);
        }}
      >
        {m.dismiss}
      </button>
    </div>
  );
}

type InstallEvent = Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> };

/** Invites phone users to add the platform to the home screen: the browser's own button on Android,
    and the Share-menu steps on iPhone, where notifications only work once it is installed. */
export function InstallHint() {
  const m = useM().install;
  const [mode, setMode] = useState<"ios" | "android" | null>(null);
  const [evt, setEvt] = useState<InstallEvent | null>(null);

  useEffect(() => {
    if (isStandalone() || inAppBrowser()) return;
    const until = Number(localStorage.getItem("installLater") ?? 0);
    if (Date.now() < until) return;
    // Wait for the second visit, so a new student sees the platform before being asked.
    const visits = Number(localStorage.getItem("visits") ?? 0) + 1;
    localStorage.setItem("visits", String(visits));
    if (visits < 2) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (isIOS()) setMode("ios");
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvt(e as InstallEvent);
      setMode("android");
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  if (!mode) return null;
  const later = () => {
    localStorage.setItem("installLater", String(Date.now() + 14 * 86_400_000));
    setMode(null);
  };
  return (
    <div role="dialog" aria-label={m.title} className="install-hint card fixed inset-x-3 z-40 flex items-start gap-3 p-4 shadow-lg md:hidden">
      <span className="grid size-10 shrink-0 place-items-center rounded-md bg-primary-soft text-primary">
        <Icon name="phone" size={20} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <strong className="t-sm">{m.title}</strong>
        <p className="t-xs t-muted">
          {mode === "ios" ? (
            <>
              {m.iosBody.split("{share}")[0]}
              <Icon name="share" size={14} className="inline align-text-bottom" />
              {m.iosBody.split("{share}")[1]}
            </>
          ) : (
            m.androidBody
          )}
        </p>
        <div className="flex gap-2">
          {mode === "android" && evt && (
            <button
              className="btn btn-primary btn-sm"
              onClick={async () => {
                await evt.prompt();
                await evt.userChoice.catch(() => undefined);
                setMode(null);
              }}
            >
              {m.button}
            </button>
          )}
          <button className="btn btn-ghost btn-sm" onClick={later}>{m.later}</button>
        </div>
      </div>
    </div>
  );
}
