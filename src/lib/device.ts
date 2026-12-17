"use client";

/* What the phone or computer can do, and small helpers that work the same on all of them:
   notifications through the service worker (the only way Android and iPhone show them),
   keeping the screen on during focus, and spotting in-app browsers and very old browsers. */

const ua = () => (typeof navigator === "undefined" ? "" : navigator.userAgent);

export const isIOS = () =>
  /iPad|iPhone|iPod/.test(ua()) || (typeof navigator !== "undefined" && navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
export const isAndroid = () => /Android/i.test(ua());

/** Opened from the home screen as an installed app. */
export const isStandalone = () =>
  typeof window !== "undefined" &&
  (window.matchMedia?.("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);

/** The app whose built-in browser opened the site, or null in a normal browser.
    Google sign-in refuses these browsers, and many of them block downloads and notifications. */
export function inAppBrowser(): string | null {
  const u = ua();
  if (/Instagram/i.test(u)) return "Instagram";
  if (/FBAN|FBAV|FB_IAB|FBIOS/i.test(u)) return "Facebook";
  if (/musical_ly|BytedanceWebview|TikTok/i.test(u)) return "TikTok";
  if (/Snapchat/i.test(u)) return "Snapchat";
  if (/Twitter|TwitterAndroid/i.test(u)) return "X";
  if (/\bLine\//i.test(u)) return "LINE";
  if (/LinkedInApp/i.test(u)) return "LinkedIn";
  if (/Telegram/i.test(u)) return "Telegram";
  if (/WhatsApp/i.test(u)) return "WhatsApp";
  if (/Android/.test(u) && /; wv\)/.test(u)) return "app";
  return null;
}

/** On Android, a link that opens the same page in Chrome. */
export const chromeIntent = (href: string) => {
  const u = new URL(href);
  return `intent://${u.host}${u.pathname}${u.search}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(href)};end`;
};

/** True when the browser lacks the modern CSS the design is built on (Safari before 16.4, Chrome before 111). */
export function oldBrowser(): boolean {
  if (typeof CSS === "undefined" || !CSS.supports) return true;
  return !CSS.supports("color", "color-mix(in srgb, red 50%, blue)");
}

export const notificationsSupported = () => typeof window !== "undefined" && "Notification" in window;

/** Shows a notification. Uses the service worker where it can, since phones refuse `new Notification()`. */
export async function notify(title: string, body?: string, url = "/dashboard") {
  if (!notificationsSupported() || Notification.permission !== "granted") return;
  const opts: NotificationOptions = { body, icon: "/icon-192.png", badge: "/icon-192.png", lang: document.documentElement.lang, dir: "auto", data: { url } };
  try {
    const reg = "serviceWorker" in navigator ? await navigator.serviceWorker.getRegistration() : undefined;
    if (reg) return void (await reg.showNotification(title, opts));
  } catch {}
  try {
    new Notification(title, opts);
  } catch {}
}

/** Asks for notification permission once, after a tap. Returns the answer. */
export async function askNotifications(): Promise<NotificationPermission | "unsupported"> {
  if (!notificationsSupported()) return "unsupported";
  if (Notification.permission !== "default") return Notification.permission;
  try {
    return await Notification.requestPermission();
  } catch {
    return "denied";
  }
}

type Sentinel = { release(): Promise<void>; released: boolean };
/** Keeps the screen on until the returned function is called; asks again when the student returns to the page. */
export function keepAwake(): () => void {
  const wl = (navigator as Navigator & { wakeLock?: { request(t: "screen"): Promise<Sentinel> } }).wakeLock;
  if (!wl) return () => {};
  let lock: Sentinel | null = null;
  let stopped = false;
  const take = async () => {
    if (stopped || document.hidden || (lock && !lock.released)) return;
    try {
      lock = await wl.request("screen");
    } catch {}
  };
  const onVis = () => void take();
  document.addEventListener("visibilitychange", onVis);
  void take();
  return () => {
    stopped = true;
    document.removeEventListener("visibilitychange", onVis);
    void lock?.release().catch(() => {});
  };
}
