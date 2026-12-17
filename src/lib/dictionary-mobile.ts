"use client";

import { useI18n } from "@/components/Providers";

/* Text for phones and browsers: in-app browser warning, install guide, old browsers, the menu's
   own pages for files, summaries and quizzes, the landing page's app preview, and focus mode. */

const ar = {
  inApp: {
    title: "أنت فاتح المنصة من داخل {app}",
    body: "متصفح التطبيقات يمنع الدخول بحساب Google ويوقف التنبيهات. افتح المنصة في Safari أو Chrome عشان كل شي يشتغل.",
    ios: "اضغط ⋯ أو زر المشاركة فوق أو تحت، ثم «فتح في Safari» أو «فتح في المتصفح».",
    android: "افتح في Chrome",
    copy: "انسخ الرابط",
    copied: "تم النسخ، الصقه في Safari أو Chrome",
    app: "تطبيق",
  },
  old: {
    title: "متصفحك قديم",
    body: "بعض الألوان والأزرار ما راح تظهر صح. حدّث Safari أو Chrome من إعدادات جهازك، أو افتح المنصة من متصفح أحدث.",
    dismiss: "فهمت",
  },
  install: {
    title: "ثبّت المنصة على جوالك",
    iosBody: "تفتح بضغطة مثل التطبيق، وتوصلك التنبيهات على الآيفون. اضغط زر المشاركة {share} ثم «إضافة إلى الشاشة الرئيسية».",
    androidBody: "تفتح بضغطة مثل التطبيق، وتشتغل بدون إنترنت للصفحات اللي فتحتها قبل.",
    button: "تثبيت",
    later: "لاحقًا",
    iosNotif: "على الآيفون التنبيهات تشتغل بس بعد تثبيت المنصة على الشاشة الرئيسية.",
  },
  focus: {
    awake: "الشاشة بتبقى شغالة لين تخلص الجلسة.",
    iosTip: "نصيحة للآيفون: فعّل وضع «التركيز» أو «عدم الإزعاج» من مركز التحكم، لأن ملء الشاشة غير متاح في Safari على الآيفون.",
  },
  menu: { show: "عرض الكل", hide: "إخفاء", toggle: "إظهار أو إخفاء {name}" },
  offline: "أنت بدون إنترنت. ملخصاتك وبطاقاتك وموادك اللي فتحتها قبل تشتغل عادي، والمساعد ورفع الملفات يرجعون لما يرجع الاتصال.",
  zoom: { in: "تكبير", out: "تصغير", fit: "ملاءمة الشاشة" },
  mine: {
    files: "ملفاتي",
    summaries: "ملخصاتي",
    quizzes: "اختباراتي",
    filesSub: "كل ملفاتك من كل المواد في مكان واحد.",
    summariesSub: "الملخصات والملاحظات وتفريغ المحاضرات اللي حفظتها.",
    quizzesSub: "كل الاختبارات اللي سويتها من ملفاتك.",
    search: "ابحث بالاسم...",
    allSubjects: "كل المواد",
    emptyFiles: "ما رفعت ملفات للحين",
    emptySummaries: "ما حفظت ملخصات للحين",
    emptyQuizzes: "ما سويت اختبارات للحين",
    emptySub: "افتح مادة من «موادي» وارفع ملفك، والباقي علينا.",
    goSubjects: "افتح موادي",
    noMatch: "ما فيه نتائج تطابق بحثك",
    questions: "{n} سؤال",
    open: "فتح",
    kinds: { note: "ملاحظة", transcript: "تفريغ محاضرة", guide: "دليل مذاكرة" },
  },
  land: {
    shotTitle: "كل دراستك في شاشة وحدة",
    shotSub: "القائمة على الجنب فيها كل شي: ملفاتك وملخصاتك واختباراتك وجدولك.",
    lookTitle: "مظهري: خلّها على ذوقك",
    lookSub: "اختر لونك المفضل، وحط اسم جامعتك وشعارها، وكبّر الخط أو صغّره. يظهر لك أنت بس.",
    lookTry: "جرّب لون:",
    phoneTitle: "على الجوال كأنها تطبيق",
    phoneSub: "ثبّتها على الشاشة الرئيسية، وكمّل مذاكرتك من أي مكان.",
    menu: ["الرئيسية", "موادي", "ملفاتي", "ملخصاتي", "اختباراتي", "المراجعة", "المساعد الذكي", "الجدول", "مظهري"],
    file: "الفصل الثالث: الخلية.pdf",
    summary: "الملخص",
    summaryLines: ["الميتوكوندريا تنتج الطاقة (ATP) للخلية.", "الغشاء البلازمي يتحكم بدخول وخروج المواد.", "النواة تحفظ المادة الوراثية DNA."],
    quiz: "اختبار سريع · 10 أسئلة",
    university: "جامعتك",
    college: "كليتك",
    font: "حجم الخط",
    corners: "الزوايا",
    colors: "اللون",
  },
};

export type MobileDict = typeof ar;

const en: MobileDict = {
  inApp: {
    title: "You opened the platform inside {app}",
    body: "In-app browsers block Google sign-in and notifications. Open the platform in Safari or Chrome so everything works.",
    ios: "Tap ⋯ or the share button, then “Open in Safari” or “Open in browser”.",
    android: "Open in Chrome",
    copy: "Copy link",
    copied: "Copied. Paste it in Safari or Chrome",
    app: "an app",
  },
  old: {
    title: "Your browser is out of date",
    body: "Some colours and buttons won't show correctly. Update Safari or Chrome in your device settings, or use a newer browser.",
    dismiss: "Got it",
  },
  install: {
    title: "Install the platform on your phone",
    iosBody: "It opens in one tap like an app, and notifications work on iPhone. Tap Share {share}, then “Add to Home Screen”.",
    androidBody: "It opens in one tap like an app, and pages you've opened work offline.",
    button: "Install",
    later: "Later",
    iosNotif: "On iPhone, notifications only work after you add the platform to your Home Screen.",
  },
  focus: {
    awake: "Your screen stays on until the session ends.",
    iosTip: "iPhone tip: turn on Focus or Do Not Disturb in Control Centre; Safari on iPhone can't go full screen.",
  },
  menu: { show: "Show all", hide: "Hide", toggle: "Show or hide {name}" },
  offline: "You're offline. Summaries, cards and subjects you've opened before still work; the assistant and uploads come back with the connection.",
  zoom: { in: "Zoom in", out: "Zoom out", fit: "Fit to screen" },
  mine: {
    files: "My files",
    summaries: "My summaries",
    quizzes: "My quizzes",
    filesSub: "Every file from every subject in one place.",
    summariesSub: "Summaries, notes and lecture transcripts you saved.",
    quizzesSub: "Every quiz you made from your files.",
    search: "Search by name...",
    allSubjects: "All subjects",
    emptyFiles: "No files yet",
    emptySummaries: "No saved summaries yet",
    emptyQuizzes: "No quizzes yet",
    emptySub: "Open a subject in My subjects and upload a file; we'll do the rest.",
    goSubjects: "Open My subjects",
    noMatch: "Nothing matches your search",
    questions: "{n} questions",
    open: "Open",
    kinds: { note: "Note", transcript: "Lecture transcript", guide: "Study guide" },
  },
  land: {
    shotTitle: "All your studies on one screen",
    shotSub: "The side menu has it all: your files, summaries, quizzes and schedule.",
    lookTitle: "Appearance: make it yours",
    lookSub: "Pick your colour, add your university's name and logo, and make the text bigger or smaller. Only you see it.",
    lookTry: "Try a colour:",
    phoneTitle: "Like an app on your phone",
    phoneSub: "Add it to your Home Screen and keep studying anywhere.",
    menu: ["Home", "My subjects", "My files", "My summaries", "My quizzes", "Review", "AI assistant", "Schedule", "Appearance"],
    file: "Chapter 3: The cell.pdf",
    summary: "Summary",
    summaryLines: ["Mitochondria make the cell's energy (ATP).", "The cell membrane controls what goes in and out.", "The nucleus keeps the genetic material, DNA."],
    quiz: "Quick quiz · 10 questions",
    university: "Your university",
    college: "Your college",
    font: "Text size",
    corners: "Corners",
    colors: "Colour",
  },
};

const dicts = { ar, en };

export function useM(): MobileDict {
  return dicts[useI18n().locale];
}
