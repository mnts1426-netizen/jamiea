"use client";

import { LegalPage, type LegalDoc } from "@/components/LegalPage";

const ar: LegalDoc = {
  title: "سياسة الخصوصية",
  updated: "آخر تحديث: 16 ديسمبر 2026",
  intro: "خصوصيتك مهمة لنا. هذي الصفحة توضّح وش البيانات اللي نجمعها، وليش، ووين تنحفظ، ووش حقوقك عليها، بما يتوافق مع نظام حماية البيانات الشخصية في المملكة العربية السعودية.",
  sections: [
    { h: "البيانات اللي نجمعها", p: [
      "بيانات الحساب: اسمك واسم المستخدم، وبريدك إذا سجّلت بحساب Google.",
      "اللي تضيفه أنت: موادك وملفاتك وجدولك ومهامك وجلسات المذاكرة وشروحاتك في \"اشرحها بأسلوبك\" وإعدادات \"مظهري\" (ومنها اسم جامعتك وشعارها إذا أضفتها).",
      "بيانات الاستخدام: عدد طلبات الذكاء الاصطناعي في اليوم، عشان نطبّق الحد اليومي.",
    ] },
    { h: "ليش نستخدمها", p: [
      "عشان نقدّم لك خدمات المنصة فقط: نحفظ دراستك، ونلخّص ملفاتك، ونسوي لك الاختبارات، ونحسب نقاطك.",
      "ما نبيع بياناتك، وما نستخدمها للإعلانات، وما نشاركها مع أحد إلا مزوّدي الخدمة المذكورين تحت بالقدر اللازم لتشغيل المنصة.",
    ] },
    { h: "وين تنحفظ بياناتك", p: [
      "الحساب والبيانات الدراسية في Google Firebase، بمنطقة الدمام (me-central2).",
      "الملفات اللي ترفعها في Supabase Storage، وكل ملف خاص بحسابك.",
      "لما تطلب من المساعد يلخّص أو يشرح أو يقيّم، يُرسل النص أو الملف لخدمة Google Gemini عشان تعالجه. في الخطة المجانية من Gemini قد تستخدم Google المحتوى المرسل لتحسين خدماتها، فلا ترسل للمساعد معلومات شخصية حساسة.",
    ] },
    { h: "حقوقك", p: [
      "لك الحق تطّلع على بياناتك وتصحّحها وتنزّل نسخة منها وتحذفها، وتسحب موافقتك في أي وقت.",
      "تقدر تنزّل بياناتك أو تحذف حسابك بالكامل من صفحة \"حسابي\" داخل المنصة. الحذف يشمل ملفاتك وكل بياناتك الدراسية.",
    ] },
    { h: "مدة الاحتفاظ", p: [
      "نحتفظ ببياناتك ما دام حسابك موجود. إذا حذفت حسابك تنحذف بياناتك من أنظمتنا فورًا، وقد تبقى في نسخ احتياطية عند المزوّدين لمدة أقصاها 30 يوم.",
    ] },
    { h: "الأمان", p: [
      "الاتصال بالمنصة مشفّر، وكل طالب ما يقدر يوصل إلا لبياناته. ومع ذلك ما فيه نظام آمن 100%، فاستخدم كلمة مرور قوية وما تشاركها مع أحد.",
    ] },
    { h: "الطلاب تحت 18 سنة", p: [
      "إذا كان عمرك أقل من 18 سنة، استخدم المنصة بعلم ولي أمرك وموافقته.",
    ] },
    { h: "التواصل", p: [
      "لأي سؤال أو طلب يخص بياناتك، استخدم زر \"بلّغ عن مشكلة\" داخل المنصة، ونرد عليك في أقرب وقت.",
      "إذا غيّرنا هذي السياسة بشكل مهم، نبلّغك داخل المنصة قبل ما يبدأ التغيير.",
    ] },
  ],
};

const en: LegalDoc = {
  title: "Privacy policy",
  updated: "Last updated: 16 December 2026",
  intro: "Your privacy matters to us. This page explains what data we collect, why, where it is kept and your rights over it, in line with Saudi Arabia's Personal Data Protection Law.",
  sections: [
    { h: "What we collect", p: [
      "Account data: your name and username, and your email if you sign in with Google.",
      "What you add: your subjects, files, timetable, tasks, study sessions, your explanations in \"Explain it your way\" and your \"My look\" settings (including your university's name and logo if you add them).",
      "Usage data: how many AI requests you make each day, to apply the daily limit.",
    ] },
    { h: "Why we use it", p: [
      "Only to provide the platform: saving your study, summarising your files, making quizzes and counting your points.",
      "We don't sell your data, use it for ads, or share it with anyone except the service providers below, as far as needed to run the platform.",
    ] },
    { h: "Where your data is kept", p: [
      "Your account and study data in Google Firebase, in the Dammam region (me-central2).",
      "Files you upload in Supabase Storage, each one private to your account.",
      "When you ask the assistant to summarise, explain or assess, the text or file is sent to Google Gemini to process it. On Gemini's free tier Google may use what is sent to improve its services, so don't send sensitive personal information to the assistant.",
    ] },
    { h: "Your rights", p: [
      "You may see, correct, download and delete your data, and withdraw your consent at any time.",
      "Download your data or delete your whole account from the \"My account\" page inside the platform. Deleting removes your files and all your study data.",
    ] },
    { h: "How long we keep it", p: [
      "As long as your account exists. If you delete your account your data is removed from our systems at once, and may stay in our providers' backups for up to 30 days.",
    ] },
    { h: "Security", p: [
      "Connections are encrypted and each student can reach only their own data. No system is 100% secure, so use a strong password and never share it.",
    ] },
    { h: "Students under 18", p: [
      "If you are under 18, use the platform with your parent's or guardian's knowledge and consent.",
    ] },
    { h: "Contact", p: [
      "For any question or request about your data, use the \"Report a problem\" button inside the platform and we'll reply as soon as we can.",
      "If we change this policy in an important way, we'll tell you inside the platform before the change starts.",
    ] },
  ],
};

export default function Privacy() {
  return <LegalPage doc={{ ar, en }} />;
}
