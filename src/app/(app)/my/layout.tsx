import type { ReactNode } from "react";
import { SectionTabs } from "@/components/SectionTabs";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <SectionTabs label="myLibrary" tabs={[{ key: "myFiles", href: "/my/files" }, { key: "mySummaries", href: "/my/summaries" }, { key: "myQuizzes", href: "/my/quizzes" }]}>
      {children}
    </SectionTabs>
  );
}
