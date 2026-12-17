import { cellOf, type Sheet } from "@/lib/xlsx";

/* The "download my data" JSON turned into readable sheets: the account, one sheet per kind of data, and
   the links to uploaded files. File texts and usage meters are left out (they are in the JSON copy). */

type Node = { data?: Record<string, unknown> | null } & Record<string, unknown>;
type Export = { exportedAt?: string; account?: Record<string, unknown>; data?: Node; files?: { name: string; url: string }[] };

const SHEETS: Record<string, [string, string]> = {
  subjects: ["المواد", "Subjects"],
  files: ["الملفات", "Files"],
  tasks: ["المهام", "Tasks"],
  lectures: ["المحاضرات", "Lectures"],
  quizzes: ["الاختبارات", "Quizzes"],
  attempts: ["محاولات الاختبارات", "Quiz attempts"],
  sessions: ["جلسات المذاكرة", "Study sessions"],
  cards: ["البطاقات", "Flashcards"],
  notes: ["الملاحظات", "Notes"],
  notebooks: ["الدفاتر", "Notebooks"],
  expenses: ["المصروفات", "Expenses"],
  feynman: ["اشرحها بأسلوبك", "Explain it"],
  chats: ["المحادثات", "Chats"],
};
const SKIP = new Set(["data", "fileText", "usage"]);
const HEAD: Record<string, string> = {
  name: "الاسم", title: "العنوان", createdAt: "تاريخ الإنشاء", updatedAt: "آخر تعديل", subjectId: "المادة", front: "الوجه", back: "الظهر",
  due: "الموعد", done: "تم", priority: "الأولوية", category: "التصنيف", size: "الحجم (بايت)", contentType: "النوع", text: "النص", content: "المحتوى",
  score: "الدرجة", total: "من", minutes: "الدقائق", amount: "المبلغ", date: "التاريخ", code: "الرمز", notes: "ملاحظات", url: "الرابط",
};

export function dataSheets(x: Export, locale: "ar" | "en"): Sheet[] {
  const ar = locale === "ar";
  const p = (x.data?.data ?? {}) as Record<string, unknown>;
  const sheets: Sheet[] = [
    {
      name: ar ? "الحساب" : "Account",
      rows: [
        [ar ? "البند" : "Item", ar ? "القيمة" : "Value"],
        [ar ? "الاسم" : "Name", cellOf(p.name)],
        [ar ? "اسم المستخدم" : "Username", cellOf(p.username)],
        [ar ? "البريد" : "Email", cellOf(x.account?.email)],
        [ar ? "الباقة" : "Plan", cellOf(p.plan)],
        [ar ? "تاريخ إنشاء الحساب" : "Account created", cellOf(x.account?.createdAt)],
        [ar ? "تاريخ التنزيل" : "Downloaded", cellOf(x.exportedAt)],
      ],
    },
  ];
  for (const [col, items] of Object.entries(x.data ?? {})) {
    if (SKIP.has(col) || !items || typeof items !== "object") continue;
    const docs = Object.entries(items as Record<string, Node>).map(([id, n]) => ({ id, ...(n?.data ?? {}) }) as Record<string, unknown>);
    if (!docs.length) continue;
    // Columns: every field any item has, ordered by how many items have it, at most 30.
    const count = new Map<string, number>();
    for (const d of docs) for (const k of Object.keys(d)) count.set(k, (count.get(k) ?? 0) + 1);
    const keys = [...count.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k).filter((k) => k !== "id").slice(0, 29);
    const head = ["id", ...keys].map((k) => (ar ? (HEAD[k] ?? k) : k));
    const label = SHEETS[col]?.[ar ? 0 : 1] ?? col;
    sheets.push({ name: label, rows: [head, ...docs.map((d) => ["id", ...keys].map((k) => cellOf(d[k])))] });
  }
  if (x.files?.length) {
    sheets.push({
      name: ar ? "روابط الملفات" : "File links",
      rows: [[ar ? "الملف" : "File", ar ? "رابط التنزيل (24 ساعة)" : "Download link (24 hours)"], ...x.files.map((f) => [f.name, f.url])],
    });
  }
  return sheets;
}
