import type { ReactNode } from "react";
import { SectionTabs } from "@/components/SectionTabs";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <SectionTabs label="myProgress" tabs={[{ key: "progressPoints", href: "/progress" }, { key: "stats", href: "/stats" }]}>
      {children}
    </SectionTabs>
  );
}
