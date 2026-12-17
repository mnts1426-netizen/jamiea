"use client";

import { useEffect } from "react";
import { useI18n } from "@/components/Providers";
import { Icon } from "@/components/Icon";
import { Chat } from "@/components/Chat";

export function AssistantPanel({ open, onClose, subject }: { open: boolean; onClose: () => void; subject?: string }) {
  const { t } = useI18n();
  // Escape closes the panel, as with the app's other pop-ups.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-black/30 transition-opacity ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
        onClick={onClose}
      />
      <aside
        aria-hidden={!open}
        inert={!open}
        aria-label={t.assistant}
        className={`fixed inset-y-0 end-0 z-50 flex w-full max-w-md flex-col gap-4 border-s border-line bg-card p-5 shadow-2xl transition-transform duration-300 ${
          open ? "translate-x-0" : "ltr:translate-x-full rtl:-translate-x-full"
        }`}
      >
        <div className="flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-xl bg-acc-soft text-acc">
            <Icon name="sparkle" />
          </div>
          <strong className="flex-1">{t.assistant}</strong>
          <button className="btn btn-ghost !min-h-10 !px-2.5" onClick={onClose} aria-label={t.close}>
            <Icon name="x" size={18} />
          </button>
        </div>
        <Chat subject={subject} />
      </aside>
    </>
  );
}
