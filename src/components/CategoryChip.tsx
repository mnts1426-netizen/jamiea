"use client";

import { useI18n } from "@/components/Providers";
import type { Category } from "@/lib/data";

const STYLE: Record<Category, string> = {
  summary: "bg-acc-soft text-acc",
  collection: "bg-warm-soft text-warm",
  pastExam: "bg-ok-soft text-ok",
  explanation: "bg-bg text-ink",
  notes: "bg-bg text-mute",
  other: "bg-bg text-mute",
};

export function useCategoryLabel() {
  const { t } = useI18n();
  return (c: Category) =>
    ({
      summary: t.catSummary,
      collection: t.catCollection,
      pastExam: t.catPastExam,
      explanation: t.catExplanation,
      notes: t.catNotes,
      other: t.catOther,
    })[c];
}

export function CategoryChip({ category }: { category: Category }) {
  const label = useCategoryLabel();
  return <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${STYLE[category] ?? STYLE.other}`}>{label(category ?? "other")}</span>;
}
