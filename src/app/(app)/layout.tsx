import { Suspense, type ReactNode } from "react";
import { AppShell } from "@/components/AppShell";
import { Announcements } from "@/components/Announcements";
import { Feedback } from "@/components/Feedback";
import { ErrorReporter } from "@/components/ErrorReporter";
import { AiNotice } from "@/components/AiNotice";

// The student area depends on the signed-in user, so it renders in the browser.
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense>
      <AppShell>
        <Announcements />
        {children}
        <Feedback />
        <ErrorReporter />
        <AiNotice />
      </AppShell>
    </Suspense>
  );
}
