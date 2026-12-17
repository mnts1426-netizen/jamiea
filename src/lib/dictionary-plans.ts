"use client";

import { useI18n } from "@/components/Providers";
import { LIMITS, type PlanId, type UsageKind } from "@/lib/limits";

/* Text for plans, prices, usage limits, the trial, codes and the owner's plan tools. */

/** Prices in Saudi riyals (what is charged) with the US dollar shown first. */
export const PRICES: Record<Exclude<PlanId, "free">, { month: number; term: number; usdMonth: number; usdTerm: number }> = {
  basic: { month: 19, term: 49, usdMonth: 5, usdTerm: 13 },
  premium: { month: 39, term: 119, usdMonth: 10, usdTerm: 32 },
};

const gb = (mb: number) => (mb >= 1024 ? `${mb / 1024} GB` : `${mb} MB`);
const hours = (min: number, ar: boolean) => (min >= 60 ? `${min / 60} ${ar ? (min / 60 >= 3 && min / 60 <= 10 ? "ساعات" : "ساعة") : min / 60 === 1 ? "hour" : "hours"}` : `${min} ${ar ? "دقيقة" : "minutes"}`);

function features(plan: PlanId, ar: boolean): string[] {
  const l = LIMITS[plan];
  const common = ar
    ? ["كل أدوات المذاكرة: الجدول، المهام، المراجعة، الدفاتر، وضع التركيز، الأصوات", "ملخصات واختبارات وبطاقات وخرائط ذهنية من ملفاتك"]
    : ["Every study tool: schedule, tasks, review, notebooks, focus mode, sounds", "Summaries, quizzes, flashcards and mind maps from your files"];
  const ai = ar
    ? [`${l.window} وحدة كل 5 ساعات، و${l.week} وحدة في الأسبوع`, `تفريغ صوت المحاضرات: ${hours(l.audioMinutes, true)} في الأسبوع`, `مساحة ملفات ${gb(l.storageMB)}`]
    : [`${l.window} units every 5 hours, ${l.week} a week`, `Lecture audio to text: ${hours(l.audioMinutes, false)} a week`, `${gb(l.storageMB)} of file storage`];
  const extra: Record<PlanId, string[]> = ar
    ? { free: [], basic: ["محادثة أطول مع المساعد"], premium: ["أقوى نموذج للمحادثة", "أعلى حدود في المنصة"] }
    : { free: [], basic: ["Longer chats with the assistant"], premium: ["The strongest chat model", "The highest limits on the platform"] };
  return [...ai, ...extra[plan], ...common];
}

const ar = {
  names: { free: "مجانية", basic: "طالب", premium: "متفوق" } as Record<PlanId, string>,
  taglines: {
    free: "تبدأ فيها وتكمل عليها",
    basic: "للي يذاكر كل يوم",
    premium: "للي يبي كل شي بدون حدود تقريبا",
  } as Record<PlanId, string>,
  features: (p: PlanId) => features(p, true),
  perMonth: "/ شهريا",
  perTerm: "/ للفصل",
  monthly: "شهري",
  termly: "فصلي (4 شهور)",
  sar: "ر.س",
  free: "مجانا",
  current: "باقتك الحالية",
  until: "سارية لين {date}",
  ended: "انتهت باقتك ورجعت للمجانية. كل بياناتك محفوظة.",
  choose: "اطلب الاشتراك",
  requested: "وصل طلبك. بنفعّل لك الباقة ونبلغك.",
  payNote: "الدفع الإلكتروني قريبا. الحين نفعّل الاشتراك يدويا بعد طلبك، والسعر يُدفع بالريال.",
  unitsHelp: "كيف تنحسب الوحدات؟ رسالة المحادثة = وحدة، التلخيص أو الاختبار أو أدوات المذاكرة من ملف = 3 وحدات، تصنيف الملف عند رفعه مجاني. وتتجدد كل 5 ساعات من أول طلب، والحد الأسبوعي يتجدد بعد 7 أيام من أول طلب.",
  title: "الباقات",
  sub: "كل الباقات فيها كل الأدوات. الفرق في كمية استخدام المساعد الذكي والمساحة.",
  trial: {
    title: "جرّب «متفوق» 7 أيام مجانا",
    body: "مرة وحدة لكل حساب ولكل جهاز. بعد 7 أيام ترجع للمجانية تلقائيا وكل بياناتك تبقى.",
    start: "ابدأ التجربة",
    started: "بدأت تجربتك! تنتهي {date}.",
    used: "استخدمت التجربة المجانية من قبل.",
    device: "هذا الجهاز استُخدم لتجربة من قبل.",
    paid: "عندك باقة مدفوعة الحين.",
  },
  code: {
    title: "عندك كود خصم؟",
    ph: "اكتب الكود",
    apply: "تطبيق",
    granted: "تم! تفعّلت لك باقة «{plan}» لين {date}.",
    discount: "تم حفظ خصم {n}٪ على باقة «{plan}». بيتطبق لما تطلب الاشتراك.",
    invalid: "الكود غير صحيح أو انتهى.",
    usedUp: "الكود وصل حده الأعلى.",
    already: "استخدمت هذا الكود من قبل.",
    saved: "خصمك المحفوظ: {n}٪ على «{plan}»",
  },
  usage: {
    title: "استهلاكي",
    sub: "كم استخدمت من المساعد الذكي، ومتى يتجدد، ووين راح أكثره.",
    window: "حد الـ 5 ساعات",
    week: "الحد الأسبوعي",
    audio: "تفريغ الصوت (دقائق)",
    storage: "المساحة",
    resetsIn: "يتجدد بعد {time}",
    fresh: "جاهز بالكامل",
    left: "باقي {n} من {t}",
    where: "وين راح استهلاكك هالأسبوع",
    none: "ما استخدمت المساعد هالأسبوع للحين.",
    kinds: {
      chat: "المحادثة",
      summary: "التلخيص",
      quiz: "الاختبارات",
      study: "أدوات المذاكرة",
      feynman: "اشرحها بأسلوبك",
      write: "أدوات الكتابة",
      transcribe: "تفريغ الصوت",
      classify: "تصنيف الملفات",
    } as Record<UsageKind, string>,
    units: "{n} وحدة",
    plan: "باقتك: {plan}",
    upgrade: "شوف الباقات",
    newNote: "حسابك جديد، فحد الـ 5 ساعات أقل في أول يوم، ويرتفع بكرة تلقائيا.",
  },
  limit: {
    window: "وصلت حد الـ 5 ساعات",
    windowBody: "يتجدد بعد {time}. ملخصاتك واختباراتك المحفوظة تفتحها عادي.",
    week: "وصلت الحد الأسبوعي",
    weekBody: "يتجدد بعد {time}. تقدر ترقّي باقتك لحدود أعلى.",
    audio: "خلصت دقائق تفريغ الصوت لهالأسبوع",
    audioBody: "تتجدد بعد {time}.",
    storage: "ما فيه مساحة كافية",
    storageBody: "مساحتك {t}. احذف ملفات ما تحتاجها أو رقّ باقتك.",
    details: "التفاصيل",
  },
  time: { d: "{n} يوم", h: "{n} س", m: "{n} د", soon: "أقل من دقيقة" },
  site: {
    title: "استهلاك المنصة",
    lead: "كم باقي على حدود الخطط المجانية (Gemini وFirebase وSupabase)، عشان ما تتفاجأ بحد.",
    aiToday: "طلبات الذكاء اليوم",
    cachedNote: "و{n} من الذاكرة بدون طلب جديد",
    busyToday: "مرات الازدحام اليوم",
    busyOk: "ما صار ازدحام",
    busyWarn: "وصلنا حد Gemini المجاني، فكّر بالخطة المدفوعة",
    students: "الطلاب",
    newToday: "{n} جديد اليوم",
    storage: "مساحة الملفات (من 1 GB)",
    storageNote: "{mb} MB في {n} ملف",
    week: "آخر 7 أيام",
    legend: "الغامق طلبات جديدة، والفاتح إجابات من الذاكرة.",
    consoles: "التفاصيل الكاملة:",
    error: "ما قدرنا نجيب أرقام الاستهلاك.",
  },
  admin: {
    users: "الطلاب",
    search: "ابحث باسم المستخدم أو البريد",
    plan: "الباقة",
    days: "المدة (أيام)",
    forever: "بدون نهاية",
    give: "تفعيل",
    role: "الدور",
    roles: { student: "طالب", moderator: "مشرف", admin: "المالك" } as Record<string, string>,
    status: "الحالة",
    statuses: { approved: "مفعّل", pending: "بانتظار التفعيل", suspended: "موقوف" } as Record<string, string>,
    until: "لين {date}",
    expired: "منتهية",
    more: "عرض المزيد",
    saved: "انحفظ",
    error: "ما انحفظ، جرّب مرة ثانية.",
    codes: "أكواد الخصم والهدايا",
    codesSub: "كود هدية يفعّل باقة لمدة، وكود خصم ينحفظ للطالب ويتطبق وقت الاشتراك.",
    newCode: "كود جديد",
    codeName: "الكود",
    kind: "النوع",
    kinds: { grant: "هدية (تفعيل باقة)", discount: "خصم ٪" },
    percent: "نسبة الخصم",
    maxUses: "أقصى عدد استخدام",
    expires: "ينتهي في",
    create: "إنشاء",
    disable: "إيقاف",
    enable: "تشغيل",
    uses: "{u} من {m}",
    noCodes: "ما فيه أكواد للحين.",
    onlyOwner: "المالك بس يقدر يغيّر الأدوار.",
    total: "{n} طالب",
  },
};

export type PlansDict = typeof ar;

const en: PlansDict = {
  names: { free: "Free", basic: "Student", premium: "Achiever" },
  taglines: { free: "Start here and keep going", basic: "For studying every day", premium: "For when you want it all, almost without limits" },
  features: (p: PlanId) => features(p, false),
  perMonth: "/ month",
  perTerm: "/ term",
  monthly: "Monthly",
  termly: "Per term (4 months)",
  sar: "SAR",
  free: "Free",
  current: "Your current plan",
  until: "Active until {date}",
  ended: "Your plan ended and you're back on Free. All your data is kept.",
  choose: "Request this plan",
  requested: "Request received. We'll activate your plan and let you know.",
  payNote: "Online payment is coming soon. For now we activate plans by hand after your request; prices are charged in SAR.",
  unitsHelp: "How units work: a chat message is 1 unit; a summary, quiz or study tool from a file is 3; sorting a file when you upload it is free. Units refresh 5 hours after your first request, and the weekly allowance 7 days after your first request.",
  title: "Plans",
  sub: "Every plan has every tool. The difference is how much AI help and storage you get.",
  trial: {
    title: "Try Achiever free for 7 days",
    body: "Once per account and per device. After 7 days you go back to Free automatically and keep all your data.",
    start: "Start trial",
    started: "Your trial has started! It ends {date}.",
    used: "You've already used your free trial.",
    device: "This device was already used for a trial.",
    paid: "You already have a paid plan.",
  },
  code: {
    title: "Have a code?",
    ph: "Enter code",
    apply: "Apply",
    granted: "Done! {plan} is active until {date}.",
    discount: "{n}% off {plan} saved. It applies when you request the plan.",
    invalid: "That code is wrong or has expired.",
    usedUp: "That code has reached its limit.",
    already: "You've already used this code.",
    saved: "Your saved discount: {n}% off {plan}",
  },
  usage: {
    title: "My usage",
    sub: "How much AI help you've used, when it refreshes, and where most of it went.",
    window: "5-hour limit",
    week: "Weekly limit",
    audio: "Audio to text (minutes)",
    storage: "Storage",
    resetsIn: "Refreshes in {time}",
    fresh: "Fully available",
    left: "{n} of {t} left",
    where: "Where your usage went this week",
    none: "You haven't used the assistant this week yet.",
    kinds: {
      chat: "Chat",
      summary: "Summaries",
      quiz: "Quizzes",
      study: "Study tools",
      feynman: "Explain it your way",
      write: "Writing tools",
      transcribe: "Audio to text",
      classify: "Sorting files",
    },
    units: "{n} units",
    plan: "Your plan: {plan}",
    upgrade: "See plans",
    newNote: "Your account is new, so the 5-hour limit is lower on the first day. It rises tomorrow on its own.",
  },
  limit: {
    window: "You've reached the 5-hour limit",
    windowBody: "It refreshes in {time}. Your saved summaries and quizzes still open as usual.",
    week: "You've reached the weekly limit",
    weekBody: "It refreshes in {time}. You can upgrade for higher limits.",
    audio: "You've used this week's audio minutes",
    audioBody: "They refresh in {time}.",
    storage: "Not enough storage",
    storageBody: "Your storage is {t}. Delete files you don't need or upgrade your plan.",
    details: "Details",
  },
  time: { d: "{n} d", h: "{n} h", m: "{n} min", soon: "under a minute" },
  site: {
    title: "Platform usage",
    lead: "How close the site is to the free plans' limits (Gemini, Firebase, Supabase), so a limit never comes as a surprise.",
    aiToday: "AI requests today",
    cachedNote: "plus {n} from the cache, no new request",
    busyToday: "Busy errors today",
    busyOk: "No busy errors",
    busyWarn: "Gemini's free limit was hit; consider the paid tier",
    students: "Students",
    newToday: "{n} new today",
    storage: "File storage (of 1 GB)",
    storageNote: "{mb} MB in {n} files",
    week: "Last 7 days",
    legend: "Dark is new requests, light is answers from the cache.",
    consoles: "Full details:",
    error: "Couldn't load the usage numbers.",
  },
  admin: {
    users: "Students",
    search: "Search by username or email",
    plan: "Plan",
    days: "Length (days)",
    forever: "No end",
    give: "Apply",
    role: "Role",
    roles: { student: "Student", moderator: "Moderator", admin: "Owner" },
    status: "Status",
    statuses: { approved: "Active", pending: "Waiting", suspended: "Suspended" },
    until: "until {date}",
    expired: "ended",
    more: "Show more",
    saved: "Saved",
    error: "Not saved, try again.",
    codes: "Discount and gift codes",
    codesSub: "A gift code activates a plan for a time; a discount code is saved for the student and applied when they subscribe.",
    newCode: "New code",
    codeName: "Code",
    kind: "Type",
    kinds: { grant: "Gift (activates a plan)", discount: "Discount %" },
    percent: "Discount",
    maxUses: "Max uses",
    expires: "Expires",
    create: "Create",
    disable: "Turn off",
    enable: "Turn on",
    uses: "{u} of {m}",
    noCodes: "No codes yet.",
    onlyOwner: "Only the owner can change roles.",
    total: "{n} students",
  },
};

const dicts = { ar, en };

export function useP(): PlansDict {
  return dicts[useI18n().locale];
}

/** "2 h 14 min" until a time, in the student's language. */
export function useUntil() {
  const P = useP();
  return (at: number | null | undefined, now = Date.now()) => {
    if (!at) return "";
    const mins = Math.max(0, Math.ceil((at - now) / 60000));
    if (mins < 1) return P.time.soon;
    const d = Math.floor(mins / 1440);
    const h = Math.floor((mins % 1440) / 60);
    const m = mins % 60;
    const parts = [d && P.time.d.replace("{n}", String(d)), h && P.time.h.replace("{n}", String(h)), !d && m && P.time.m.replace("{n}", String(m))].filter(Boolean);
    return parts.join(" ");
  };
}
