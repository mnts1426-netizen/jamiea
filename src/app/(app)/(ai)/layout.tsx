import type { ReactNode } from "react";
import { SectionTabs } from "@/components/SectionTabs";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <SectionTabs label="assistant" tabs={[{ key: "assistantChat", href: "/assistant" }, { key: "writing", href: "/writing" }, { key: "feynman", href: "/feynman" }]}>
      {children}
    </SectionTabs>
  );
}
