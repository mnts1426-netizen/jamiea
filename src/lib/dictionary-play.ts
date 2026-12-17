"use client";

import { useI18n } from "@/components/Providers";

/* Text for shared quizzes and flashcards (the /s/{id} page) and for practising a deck of cards. */

const ar = {
  shared: {
    quizBadge: "اختبار · {n} سؤال",
    cardsBadge: "بطاقات مراجعة · {n} بطاقة",
    from: "وصلك من {app}",
    quizSub: "صديقك يتحداك. حل الأسئلة وشوف نتيجتك على طول، بدون حساب.",
    cardsSub: "راجع البطاقات: اقلب كل بطاقة وقل إذا عرفتها، وبالنهاية تشوف وش تحتاج تراجع.",
    minutes: "حوالي {n} دقيقة",
    noAccount: "بدون تسجيل",
    instant: "النتيجة فورًا",
    start: "ابدأ",
    question: "السؤال {i} من {n}",
    card: "البطاقة {i} من {n}",
    next: "التالي",
    finish: "شوف النتيجة",
    right: "صح!",
    wrong: "خطأ. الصحيح: {a}",
    resultTitle: "نتيجتك",
    great: "ممتاز! مستواك عالي 🔥",
    good: "حلو! باقي لك شوي وتقفلها 💪",
    tryAgain: "بداية طيبة. راجع وحاول مرة ثانية 📚",
    review: "راجع أخطاءك",
    yourAnswer: "إجابتك: {a}",
    correct: "الصحيح: {a}",
    retry: "أعد المحاولة",
    challenge: "تحدّ أصحابك",
    challengeText: "جبت {s} من {t} في «{title}». تقدر تتغلب علي؟",
    copied: "انسخنا الرابط، أرسله لأصحابك.",
    ctaTitle: "سوّ اختبارات وبطاقات مثل هذي من ملفاتك",
    ctaPoints: ["ارفع ملف أو محاضرة، ويطلع لك ملخص واختبار وبطاقات", "مراجعة ذكية تذكرك باللي بتنساه", "تنافس مع أصحابك مباشرة"],
    ctaBtn: "ابدأ مجانًا",
  },
  deck: {
    flip: "اضغط البطاقة عشان تقلبها",
    show: "اقلب",
    knew: "عرفتها",
    missed: "ما عرفتها",
    knewN: "عرفت {n}",
    missedN: "ما عرفت {n}",
    again: "راجع اللي ما عرفتها ({n})",
    restart: "من البداية",
    allKnown: "عرفتها كلها! 🎉",
    front: "السؤال",
    back: "الجواب",
  },
  sharing: {
    cards: "شارك البطاقات برابط",
    cardsCopied: "انسخنا الرابط. أي أحد يفتحه يراجع بطاقاتك بدون حساب.",
    practice: "تدرّب: عرفتها أو لا",
  },
};

type PlayDict = typeof ar;

const en: PlayDict = {
  shared: {
    quizBadge: "Quiz · {n} questions",
    cardsBadge: "Flashcards · {n} cards",
    from: "Sent from {app}",
    quizSub: "A friend is challenging you. Answer the questions and see your score right away, no account needed.",
    cardsSub: "Flip each card and say whether you knew it. At the end you'll see what to review.",
    minutes: "About {n} min",
    noAccount: "No sign-up",
    instant: "Instant results",
    start: "Start",
    question: "Question {i} of {n}",
    card: "Card {i} of {n}",
    next: "Next",
    finish: "See my score",
    right: "Correct!",
    wrong: "Wrong. The answer: {a}",
    resultTitle: "Your score",
    great: "Excellent! You know this well 🔥",
    good: "Nice! Almost there 💪",
    tryAgain: "Good start. Review and try again 📚",
    review: "Review your mistakes",
    yourAnswer: "Your answer: {a}",
    correct: "Correct: {a}",
    retry: "Try again",
    challenge: "Challenge friends",
    challengeText: "I got {s} of {t} in “{title}”. Can you beat me?",
    copied: "Link copied. Send it to your friends.",
    ctaTitle: "Make quizzes and flashcards like these from your own files",
    ctaPoints: ["Upload a file or lecture and get a summary, a quiz and cards", "Smart review that reminds you before you forget", "Compete live with your friends"],
    ctaBtn: "Start free",
  },
  deck: {
    flip: "Tap the card to flip it",
    show: "Flip",
    knew: "Got it",
    missed: "Missed it",
    knewN: "Got {n}",
    missedN: "Missed {n}",
    again: "Review the ones I missed ({n})",
    restart: "Start over",
    allKnown: "You knew them all! 🎉",
    front: "Question",
    back: "Answer",
  },
  sharing: {
    cards: "Share cards by link",
    cardsCopied: "Link copied. Anyone who opens it can study your cards, no account needed.",
    practice: "Practise: got it or not",
  },
};

const dicts: Record<"ar" | "en", PlayDict> = { ar, en };

export function usePlay(): PlayDict {
  return dicts[useI18n().locale];
}
