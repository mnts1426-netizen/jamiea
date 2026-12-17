"use client";

import { collection, deleteDoc, getDocs, query, where } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { addItem, type Col } from "@/lib/data";
import { addDays, dayKey, newCard } from "@/lib/study";

/* A ready-made sample subject, so a new student sees how every page looks before adding their own.
   Everything it adds carries sample: true, so it can be removed in one go. */

const TEXT = {
  ar: {
    subject: "مهارات المذاكرة (مادة تجريبية)",
    noteTitle: "ملخص: كيف تذاكر بذكاء",
    note: [
      "## أهم الأفكار",
      "- **الاسترجاع النشط**: اختبر نفسك بدل إعادة القراءة. كل سؤال تجاوبه من ذاكرتك يثبّت المعلومة أكثر.",
      "- **التكرار المتباعد**: راجع البطاقة بعد يوم، ثم ثلاثة أيام، ثم أسبوع. المنصة تحسب لك المواعيد تلقائيًا.",
      "- **تقنية فاينمان**: اشرح الفكرة بكلمات بسيطة كأنك تعلّمها لصديق، والمكان اللي تتلعثم فيه هو اللي تحتاج تراجعه.",
      "- **جلسات تركيز قصيرة**: 25 دقيقة تركيز ثم 5 دقائق راحة.",
      "",
      "## مثال على المعادلات",
      "المنصة تعرض الرموز الرياضية بشكل واضح، مثل قانون المسافة: $d = v \\times t$، أو الصيغة التربيعية:",
      "$$x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$$",
    ].join("\n"),
    cards: [
      ["ما هو الاسترجاع النشط؟", "أن تختبر نفسك وتسترجع المعلومة من ذاكرتك بدل إعادة قراءتها."],
      ["ما هو التكرار المتباعد؟", "مراجعة المعلومة على فترات تزيد تدريجيًا: بعد يوم، ثم ثلاثة أيام، ثم أسبوع."],
      ["كم مدة جلسة البومودورو؟", "25 دقيقة تركيز، ثم 5 دقائق راحة."],
      ["ما فكرة تقنية فاينمان؟", "اشرح الفكرة بكلمات بسيطة، والجزء الذي يصعب شرحه هو ما تحتاج مراجعته."],
      ["ما قيمة $x$ إذا كان $2x + 4 = 10$؟", "$x = 3$"],
    ],
    quizTitle: "اختبار تجريبي: مهارات المذاكرة",
    quiz: [
      { q: "أي الطرق أفضل لتثبيت المعلومة؟", o: ["إعادة القراءة", "الاسترجاع النشط", "تظليل النص", "النسخ"], a: 1, e: "الاسترجاع النشط يقوّي الذاكرة أكثر من إعادة القراءة." },
      { q: "التكرار المتباعد يعني المراجعة على فترات تزيد تدريجيًا.", o: ["صح", "خطأ"], a: 0, e: "صحيح، كل مراجعة ناجحة تبعد موعد المراجعة التالية." },
      { q: "كم مدة جلسة التركيز في تقنية البومودورو؟", o: ["10 دقائق", "25 دقيقة", "60 دقيقة", "90 دقيقة"], a: 1, e: "25 دقيقة تركيز ثم 5 دقائق راحة." },
    ],
    task: "راجع بطاقات المادة التجريبية",
    exam: "اختبار تجريبي",
  },
  en: {
    subject: "Study skills (sample subject)",
    noteTitle: "Summary: how to study smart",
    note: [
      "## Key ideas",
      "- **Active recall**: test yourself instead of rereading. Each answer you pull from memory makes it stick.",
      "- **Spaced repetition**: review a card after a day, then three days, then a week. The platform schedules it for you.",
      "- **The Feynman technique**: explain the idea simply, as if teaching a friend. Where you stumble is what to review.",
      "- **Short focus sessions**: 25 minutes of focus, then a 5 minute break.",
      "",
      "## Maths example",
      "The platform shows maths clearly, like distance: $d = v \\times t$, or the quadratic formula:",
      "$$x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$$",
    ].join("\n"),
    cards: [
      ["What is active recall?", "Testing yourself and pulling the answer from memory instead of rereading."],
      ["What is spaced repetition?", "Reviewing at growing gaps: after a day, then three days, then a week."],
      ["How long is a Pomodoro?", "25 minutes of focus, then a 5 minute break."],
      ["What is the Feynman technique?", "Explain the idea simply; the part that is hard to explain is what to review."],
      ["What is $x$ if $2x + 4 = 10$?", "$x = 3$"],
    ],
    quizTitle: "Sample quiz: study skills",
    quiz: [
      { q: "Which method makes information stick best?", o: ["Rereading", "Active recall", "Highlighting", "Copying"], a: 1, e: "Active recall builds memory more than rereading." },
      { q: "Spaced repetition means reviewing at growing gaps.", o: ["True", "False"], a: 0, e: "Right: each good review pushes the next one further out." },
      { q: "How long is a Pomodoro focus session?", o: ["10 minutes", "25 minutes", "60 minutes", "90 minutes"], a: 1, e: "25 minutes of focus, then a 5 minute break." },
    ],
    task: "Review the sample subject's cards",
    exam: "Sample exam",
  },
};

/** Adds the sample subject with a summary note, flashcards, a quiz, a task, an exam and two lectures. Returns its id. */
export async function addSample(locale: "ar" | "en"): Promise<string> {
  const T = TEXT[locale];
  const s = await addItem("subjects", { name: T.subject, code: "DEMO", sample: true });
  const subjectId = s.id;
  const today = dayKey();
  await Promise.all([
    addItem("notes", { subjectId, title: T.noteTitle, body: T.note, kind: "note", sample: true }),
    ...T.cards.map(([front, back]) => addItem("cards", { ...newCard(subjectId, front, back), sample: true })),
    addItem("quizzes", {
      subjectId,
      fileId: "",
      title: T.quizTitle,
      sample: true,
      questions: T.quiz.map((q) => ({ type: q.o.length === 2 ? "tf" : "mcq", question: q.q, options: q.o, answer: q.a, explanation: q.e })),
    }),
    addItem("tasks", { title: T.task, due: addDays(today, 1), done: false, kind: "task", subjectId, priority: "medium", sample: true }),
    addItem("tasks", { title: T.exam, due: addDays(today, 7), done: false, kind: "exam", subjectId, sample: true }),
    addItem("lectures", { subjectId, day: 0, start: "10:00", end: "11:30", weeks: "all", sample: true }),
    addItem("lectures", { subjectId, day: 2, start: "10:00", end: "11:30", weeks: "all", sample: true }),
  ]);
  return subjectId;
}

const SAMPLE_COLS: Col[] = ["notes", "cards", "quizzes", "tasks", "lectures", "attempts", "sessions"];

/** Removes everything the sample added. The subject goes last, after `beforeSubject` runs: its page closes once it is gone. */
export async function removeSample(beforeSubject?: () => void) {
  const u = auth().currentUser;
  if (!u) return;
  const col = (name: Col) => collection(db(), "users", u.uid, name);
  const subjects = await getDocs(query(col("subjects"), where("sample", "==", true)));
  const ids = subjects.docs.map((d) => d.id);
  const wipe = async (name: Col) => {
    const snap = await getDocs(query(col(name), where("sample", "==", true)));
    await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
    // Quiz results and focus sessions the student made with the sample subject go too.
    if ((name === "attempts" || name === "sessions") && ids.length) {
      const linked = await getDocs(query(col(name), where("subjectId", "in", ids.slice(0, 10))));
      await Promise.all(linked.docs.map((d) => deleteDoc(d.ref)));
    }
  };
  await Promise.all(SAMPLE_COLS.map(wipe));
  beforeSubject?.();
  await Promise.all(subjects.docs.map((d) => deleteDoc(d.ref)));
}
