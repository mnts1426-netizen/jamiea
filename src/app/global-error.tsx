"use client";

import { useEffect } from "react";
import { reportError } from "@/components/ErrorReporter";

/* Shown only when the whole page shell fails, so it cannot rely on the app's providers or styles:
   plain Arabic text, a retry, and the error sent to the owner's error list. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => reportError(error.message || "app shell crashed", error.stack ?? error.digest ?? ""), [error]);
  return (
    <html lang="ar" dir="rtl">
      <body style={{ fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0, padding: 16, textAlign: "center" }}>
        <div style={{ maxWidth: 420 }}>
          <h1 style={{ fontSize: 22 }}>صار خطأ وما قدرنا نفتح الصفحة</h1>
          <p style={{ lineHeight: 1.7 }}>سجّلنا الخطأ عشان نصلحه. جرّب مرة ثانية، وإذا تكرر حدّث الصفحة.</p>
          <button onClick={reset} style={{ font: "inherit", padding: "10px 20px", borderRadius: 10, border: "1px solid currentColor", background: "transparent", cursor: "pointer" }}>
            حاول مرة ثانية
          </button>
        </div>
      </body>
    </html>
  );
}
