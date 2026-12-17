"use client";

import { useEffect, type ReactNode } from "react";
import { useI18n } from "@/components/Providers";
import { Icon } from "@/components/Icon";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), audio[controls], video[controls]';

/** Keeps keyboard focus inside a dialog while it is open, and gives it back to where it was on close.
    Use it as a ref on the dialog element: <div role="dialog" ref={trapFocus} tabIndex={-1}>. */
export function trapFocus(box: HTMLElement | null) {
  if (!box) return;
  const before = document.activeElement as HTMLElement | null;
  const items = () => Array.from(box.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.getClientRects().length > 0);
  // Start on the first field if there is one (not on phones, where that would pop up the keyboard), otherwise on the dialog.
  const first = box.querySelector<HTMLElement>("input:not([type=hidden]):not([disabled]), textarea:not([disabled]), select:not([disabled])");
  (first && !matchMedia("(pointer: coarse)").matches ? first : box).focus({ preventScroll: true });
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== "Tab") return;
    const list = items();
    if (list.length === 0) {
      e.preventDefault();
      return;
    }
    const a = list[0];
    const z = list[list.length - 1];
    const cur = document.activeElement;
    if (e.shiftKey && (cur === a || cur === box || !box.contains(cur))) {
      e.preventDefault();
      z.focus();
    } else if (!e.shiftKey && (cur === z || !box.contains(cur))) {
      e.preventDefault();
      a.focus();
    }
  };
  document.addEventListener("keydown", onKey);
  return () => {
    document.removeEventListener("keydown", onKey);
    if (before && document.contains(before)) before.focus({ preventScroll: true });
  };
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const { t } = useI18n();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-6" onClick={onClose}>
      <div
        ref={trapFocus}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="flex max-h-[90dvh] w-full max-w-2xl flex-col rounded-t-3xl bg-card shadow-2xl outline-none sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-line p-5">
          <strong className="flex-1 text-lg">{title}</strong>
          <button className="btn btn-ghost !min-h-10 !px-2.5" onClick={onClose} aria-label={t.close}>
            <Icon name="x" size={18} />
          </button>
        </div>
        <div className="overflow-y-auto p-5 pb-[calc(20px+env(safe-area-inset-bottom))] sm:pb-5">{children}</div>
      </div>
    </div>
  );
}
