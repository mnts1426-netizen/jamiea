"use client";

import { useI18n } from "@/components/Providers";

/* Text for recordings, the subject workspace (ask your sources, audio overview) and PDF help. */

const ar = {
  audio: {
    transcribe: "فرّغها نص وملخص",
    progress: "نفرّغ الجزء {n} من {total}...",
    done: "انحفظ النص والملخص في ملاحظات المادة.",
    failed: "وقف التفريغ عند الجزء {n}. اللي انفرّغ انحفظ، وتقدر تكمل لاحقًا.",
    resume: "كمّل التفريغ",
    length: "{m} دقيقة",
    tooBig: "التسجيل أكبر من 50 ميقا. صدّره بجودة أقل (مثلًا MP3 بـ 64kbps) أو قسّمه لملفين.",
    hint: "تقدر ترفع تسجيل محاضرة بأي طول (MP3 أو M4A أو WAV) ونفرّغه لك جزء جزء.",
  },
  pdf: {
    scanned: "هذا الملف يبدو صور ممسوحة. نقرأه بالذكاء الاصطناعي، بس النتائج أدق لو الصفحات واضحة ومستقيمة.",
    big: "الملف كبير. للملخص والاختبار نقرأ أول {pages} صفحة تقريبًا، أو اختر صفحات معيّنة.",
    pages: "الصفحات",
    pagesHint: "مثلًا: 1-20 أو 5,7,9 (اتركه فاضي للكل)",
  },
  share: {
    button: "شارك برابط",
    copied: "انسخنا الرابط. أرسله لأصحابك يختبرون أنفسهم بدون حساب.",
    error: "ما قدرنا نسوي الرابط. جرّب مرة ثانية.",
    notFound: "الرابط غير صحيح، أو صاحب الاختبار حذفه.",
    shared: "اختبار من {app}",
    cta: "تبي تسوي اختبارات مثل هذا من ملفاتك ومحاضراتك؟",
    ctaBtn: "سجّل مجانًا",
  },
  chats: {
    history: "محادثاتي",
    newChat: "محادثة جديدة",
    empty: "محادثاتك تنحفظ هنا تلقائيًا بعد أول رد.",
    remove: "احذف المحادثة",
    untitled: "محادثة",
    attach: "أرفق ملف أو صورة",
    photo: "صورة أو كاميرا",
    device: "ملف من جهازك (PDF أو نص)",
    mine: "من ملفات موادي",
    pickMine: "اختر حتى 3 ملفات يجاوب منها المساعد",
    use: "استخدمها في المحادثة",
    tooBig: "الملف أكبر من 3 ميجا. ارفعه في مادتك أولًا ثم اختره من «ملفات موادي».",
    badType: "نقبل هنا PDF أو ملف نصي. للملفات الثانية ارفعها في مادتك أولًا.",
    deviceNote: "الملف يبقى معك في هذي المحادثة لين تقفلها، وما ينحفظ في حسابك.",
    removeFile: "شيل {name}",
  },
  ws: {
    title: "اسأل مصادرك",
    sub: "اختر ملفات من المادة واسأل عنها. الإجابة من ملفاتك بس، مع ذكر المصدر.",
    pick: "المصادر",
    all: "كل ملفات المادة",
    ask: "اسأل عن هذي الملفات...",
    empty: "ارفع ملفات للمادة أولًا، بعدين تقدر تسأل عنها هنا.",
    suggestions: "أسئلة مقترحة",
    s1: "وش أهم 5 أفكار في هذي الملفات؟",
    s2: "سو لي خطة مذاكرة من هذي الملفات لأسبوع",
    s3: "وش المفاهيم اللي يكثر عليها السؤال في الاختبار؟",
    overview: "ملخص صوتي",
    overviewSub: "حوار قصير بين صوتين يشرح ملفاتك، تسمعه وأنت ماشي.",
    make: "سوّه",
    making: "نكتب الحوار...",
    play: "شغّل",
    pause: "إيقاف مؤقت",
    host: "المقدّم",
    guest: "الضيف",
    noVoice: "جهازك ما فيه صوت عربي للقراءة. تقدر تقرأ الحوار مكتوب.",
    sources: "المصادر",
    tooMany: "اختر 5 ملفات بالأكثر في المرة.",
  },
};

type MediaDict = typeof ar;

const en: MediaDict = {
  audio: {
    transcribe: "Transcribe and summarise",
    progress: "Transcribing part {n} of {total}...",
    done: "The transcript and its summary are saved in the subject's notes.",
    failed: "Transcribing stopped at part {n}. What was done is saved, and you can continue later.",
    resume: "Continue transcribing",
    length: "{m} min",
    tooBig: "The recording is over 50 MB. Export it at lower quality (for example MP3 at 64 kbps) or split it in two.",
    hint: "Upload a lecture recording of any length (MP3, M4A or WAV) and we'll transcribe it part by part.",
  },
  pdf: {
    scanned: "This file looks like scanned images. AI reads it, but results are better when pages are clear and straight.",
    big: "This file is large. For summaries and quizzes we read about the first {pages} pages, or choose pages.",
    pages: "Pages",
    pagesHint: "For example: 1-20 or 5,7,9 (leave empty for all)",
  },
  share: {
    button: "Share a link",
    copied: "Link copied. Send it to friends to test themselves, no account needed.",
    error: "We couldn't make the link. Try again.",
    notFound: "This link is wrong, or the quiz was deleted.",
    shared: "A quiz from {app}",
    cta: "Want quizzes like this from your own files and lectures?",
    ctaBtn: "Sign up free",
  },
  chats: {
    history: "My chats",
    newChat: "New chat",
    empty: "Your chats are saved here automatically after the first answer.",
    remove: "Delete the chat",
    untitled: "Chat",
    attach: "Attach a file or photo",
    photo: "Photo or camera",
    device: "A file from your device (PDF or text)",
    mine: "From my subjects' files",
    pickMine: "Pick up to 3 files for the assistant to answer from",
    use: "Use them in the chat",
    tooBig: "The file is over 3 MB. Upload it to your subject first, then pick it from \"my subjects' files\".",
    badType: "PDF or text files only here. Upload other files to your subject first.",
    deviceNote: "The file stays with this chat until you close it; it isn't saved to your account.",
    removeFile: "Remove {name}",
  },
  ws: {
    title: "Ask your sources",
    sub: "Pick files from this subject and ask about them. Answers come from your files only, with the source named.",
    pick: "Sources",
    all: "All the subject's files",
    ask: "Ask about these files...",
    empty: "Upload files to this subject first, then ask about them here.",
    suggestions: "Suggested questions",
    s1: "What are the 5 most important ideas in these files?",
    s2: "Make me a one-week study plan from these files",
    s3: "Which concepts are most likely to come up in the exam?",
    overview: "Audio overview",
    overviewSub: "A short talk between two voices explaining your files, to listen to on the go.",
    make: "Make it",
    making: "Writing the talk...",
    play: "Play",
    pause: "Pause",
    host: "Host",
    guest: "Guest",
    noVoice: "Your device has no voice for reading this language. You can read the talk instead.",
    sources: "Sources",
    tooMany: "Pick at most 5 files at a time.",
  },
};

const dicts: Record<"ar" | "en", MediaDict> = { ar, en };

export function useMd(): MediaDict {
  return dicts[useI18n().locale];
}
