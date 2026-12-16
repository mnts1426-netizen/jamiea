"use client";

import { LegalPage, type LegalDoc } from "@/components/LegalPage";

const ar: LegalDoc = {
  title: "شروط الاستخدام",
  updated: "آخر تحديث: 16 ديسمبر 2026",
  intro: "باستخدامك للمنصة أنت توافق على هذي الشروط. كتبناها بشكل مختصر وواضح.",
  sections: [
    { h: "المنصة", p: [
      "منصة الطالب منصة دراسية مستقلة لكل الطلاب، وما تتبع أي جامعة أو جهة تعليمية. المنصة حاليًا في فترة تجربة ومجانية.",
    ] },
    { h: "حسابك", p: [
      "أنت مسؤول عن حسابك وكلمة المرور وعن كل اللي يصير فيه. حساب واحد لكل طالب، وما يصير تشاركه.",
    ] },
    { h: "محتواك", p: [
      "الملفات والملاحظات اللي ترفعها تبقى ملكك. تعطينا الإذن نحفظها ونعالجها بس عشان نقدّم لك الخدمة.",
      "لا ترفع محتوى ما يحق لك استخدامه، أو محتوى مخالف للأنظمة أو مسيء.",
    ] },
    { h: "الذكاء الاصطناعي", p: [
      "الملخصات والاختبارات والتقييمات تُنشأ آليًا وقد يكون فيها أخطاء. استخدمها للمراجعة والفهم، وارجع دايم لمحاضراتك ومراجعك.",
      "فيه حد يومي لطلبات الذكاء الاصطناعي عشان تبقى الخدمة متاحة للكل.",
    ] },
    { h: "الاستخدام المسموح", p: [
      "المنصة للمذاكرة والتعلّم. يُمنع استخدامها للغش في الاختبارات أو الواجبات بما يخالف أنظمة جهتك التعليمية، أو لمحاولة الوصول لبيانات غيرك، أو لتعطيل الخدمة.",
    ] },
    { h: "التوفر والتغييرات", p: [
      "نسعى تكون المنصة متاحة دايمًا، بس في فترة التجربة قد يصير توقف أو تتغيّر بعض الميزات. نبلّغك داخل المنصة بأي تغيير مهم في الشروط.",
      "قد نوقف أي حساب يخالف هذي الشروط.",
    ] },
    { h: "النظام المطبّق", p: [
      "تخضع هذي الشروط لأنظمة المملكة العربية السعودية.",
    ] },
  ],
};

const en: LegalDoc = {
  title: "Terms of use",
  updated: "Last updated: 16 December 2026",
  intro: "By using the platform you agree to these terms. We kept them short and clear.",
  sections: [
    { h: "The platform", p: [
      "This is an independent study platform for every student, not tied to any university or school. It is currently free and in testing.",
    ] },
    { h: "Your account", p: [
      "You are responsible for your account, your password and everything done with it. One account per student, not shared.",
    ] },
    { h: "Your content", p: [
      "Files and notes you upload stay yours. You let us store and process them only to provide the service.",
      "Don't upload content you have no right to use, or content that is unlawful or offensive.",
    ] },
    { h: "AI", p: [
      "Summaries, quizzes and feedback are generated automatically and can contain mistakes. Use them to review and understand, and always check your lectures and sources.",
      "There is a daily limit on AI requests so the service stays available for everyone.",
    ] },
    { h: "Acceptable use", p: [
      "The platform is for studying and learning. Don't use it to cheat on exams or assignments against your school's rules, to reach other people's data, or to disrupt the service.",
    ] },
    { h: "Availability and changes", p: [
      "We aim to keep the platform available, but during testing there may be outages and features may change. We'll tell you inside the platform about any important change to these terms.",
      "We may suspend accounts that break these terms.",
    ] },
    { h: "Governing law", p: [
      "These terms are governed by the laws of the Kingdom of Saudi Arabia.",
    ] },
  ],
};

export default function Terms() {
  return <LegalPage doc={{ ar, en }} />;
}
