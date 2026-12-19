import type { ReactNode } from "react";
import { SectionTabs } from "@/components/SectionTabs";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <SectionTabs label="calendar" tabs={[{ key: "calendar", href: "/calendar" }, { key: "schedule", href: "/schedule" }]}>
      {children}
    </SectionTabs>
  );
}
