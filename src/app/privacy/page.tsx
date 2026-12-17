"use client";

import { LegalPage, type LegalDoc } from "@/components/LegalPage";

const ar: LegalDoc = {
  title: "سياسة الخصوصية",
  updated: "آخر تحديث: 17 ديسمبر 2026",
  intro: "خصوصيتك مهمة لنا. هذي الصفحة توضّح وش البيانات اللي نجمعها، وليش، ووين تنحفظ، ومين يقدر يشوفها، ووش حقوقك عليها، بما يتوافق مع نظام حماية البيانات الشخصية في المملكة العربية السعودية.",
  sections: [
    { h: "1. مين حنا", p: [
      "منصة الطالب منصة دراسية مستقلة، ما تتبع أي جامعة أو جهة تعليمية. حنا المسؤولين عن بياناتك اللي تضيفها في المنصة.",
    ] },
    { h: "2. البيانات اللي نجمعها", p: [
      "بيانات الحساب: اسمك واسم المستخدم، وبريدك إذا سجّلت بحساب Google، وتاريخ إنشاء الحساب وآخر دخول.",
      "اللي تضيفه أنت: موادك وملفاتك وتسجيلاتك الصوتية وملاحظاتك ودفاترك وجدولك ومهامك وجلسات المذاكرة وشروحاتك في «اشرحها بأسلوبك»، وإعدادات «مظهري» ومنها اسم جامعتك وشعارها إذا أضفتها (تظهر لك أنت بس).",
      "بيانات الاستخدام: عدد طلبات الذكاء الاصطناعي ونوعها ودقائق الصوت ومساحة التخزين، عشان نطبّق حدود باقتك ونوريك استهلاكك.",
      "بيانات تقنية: نوع المتصفح والجهاز وأخطاء الصفحات، عشان نصلّح المشاكل. ومعرّف عشوائي للجهاز نحفظه مشفّرًا عشان التجربة المجانية تكون مرة وحدة لكل جهاز.",
      "طلبات الدعم: لما تبلّغ عن مشكلة أو تطلب استرجاع حسابك، نحفظ اللي تكتبه ووسيلة التواصل اللي تعطينا إياها.",
      "ما نجمع رقم هويتك ولا بيانات بطاقتك البنكية.",
    ] },
    { h: "3. ليش نستخدمها", p: [
      "عشان نشغّل المنصة لك: نحفظ دراستك، ونلخّص ملفاتك، ونسوي الاختبارات، ونحسب نقاطك، ونذكّرك بمواعيدك.",
      "عشان نحمي حسابك ونمنع إساءة الاستخدام، ونطبّق حدود الباقات.",
      "عشان نرد على طلباتك ونتحقق إن الحساب لك لما تطلب استرجاعه.",
      "ما نبيع بياناتك، وما نستخدمها للإعلانات، وما نشاركها مع أحد إلا مزوّدي الخدمة المذكورين تحت، وبالقدر اللازم لتشغيل المنصة، أو إذا طلبتها جهة رسمية مختصة بموجب النظام.",
    ] },
    { h: "4. وين تنحفظ بياناتك ومين يعالجها", p: [
      "الحساب والبيانات الدراسية في Google Firebase، بمنطقة الدمام (me-central2).",
      "الملفات والتسجيلات اللي ترفعها في Supabase Storage، وكل ملف خاص بحسابك وما ينفتح إلا برابط مؤقت.",
      "الموقع نفسه مستضاف على Vercel، واللي يسجّل عنوان IP وطلبات الصفحات لأغراض الأمان والتشغيل.",
      "لما تطلب من المساعد يلخّص أو يشرح أو يقيّم أو يفرّغ صوت، يُرسل النص أو الملف لخدمة Google Gemini عشان تعالجه. في الخطة المجانية من Gemini قد تستخدم Google المحتوى المرسل لتحسين خدماتها، فلا ترسل للمساعد معلومات شخصية حساسة.",
      "بعض هذي الخدمات تعالج البيانات خارج المملكة. باستخدامك المنصة توافق على هذا النقل بالقدر اللازم لتقديم الخدمة.",
    ] },
    { h: "5. مين يشوف بياناتك", p: [
      "أنت بس تشوف موادك وملفاتك وملاحظاتك.",
      "صاحب المنصة والمشرفين اللي يعيّنهم يشوفون اسمك واسم المستخدم وباقتك وأرقام استهلاكك، ويقدرون يراجعون طلبات الدعم. ما يفتحون ملفاتك أو ملاحظاتك إلا لو طلبت أنت ذلك لحل مشكلة.",
    ] },
    { h: "6. حقوقك", p: [
      "لك الحق تعرف وش نحفظ عنك، وتطّلع على بياناتك، وتصحّحها، وتنزّل نسخة منها، وتحذفها، وتسحب موافقتك في أي وقت.",
      "من صفحة «حسابي» تقدر تنزّل كل بياناتك في ملف واحد مع روابط لملفاتك، أو تحذف حسابك بالكامل.",
      "سحب الموافقة يعني إنك ما تقدر تكمل استخدام المنصة، لأن تشغيلها يحتاج هذي البيانات.",
    ] },
    { h: "7. مدة الاحتفاظ", p: [
      "نحتفظ ببياناتك ما دام حسابك موجود.",
      "إذا انتهت باقتك المدفوعة ترجع للباقة المجانية وتبقى كل بياناتك وملفاتك. إذا صارت ملفاتك أكبر من مساحة الباقة المجانية، تقدر تفتحها وتحذف منها، بس ما تقدر ترفع جديد لين تفضّي مساحة.",
      "إذا حذفت حسابك تنحذف بياناتك وملفاتك من أنظمتنا فورًا، وقد تبقى في نسخ احتياطية عند المزوّدين لمدة أقصاها 30 يوم.",
      "طلبات الدعم والاسترجاع نحذفها بعد ما نخلص منها.",
    ] },
    { h: "8. الأمان", p: [
      "الاتصال بالمنصة مشفّر، وكل طالب ما يقدر يوصل إلا لبياناته، ورمز الاسترجاع ما ينحفظ عندنا إلا مشفّر.",
      "تقدر تغيّر كلمة المرور وتسجّل الخروج من كل الأجهزة من صفحة «حسابي».",
      "ما فيه نظام آمن 100%. استخدم كلمة مرور قوية وما تشاركها مع أحد، وفريقنا ما يطلب منك كلمة مرورك أبدًا.",
      "إذا صار تسريب يأثر على بياناتك، نبلّغك ونبلّغ الجهة المختصة حسب النظام.",
    ] },
    { h: "9. العمر", p: [
      "المنصة للي أعمارهم 18 سنة فأكثر. إذا عرفنا إن الحساب لشخص أصغر، نوقفه ونحذف بياناته.",
    ] },
    { h: "10. التخزين في جهازك", p: [
      "نحفظ في متصفحك إعدادات بسيطة مثل اللغة والوضع الداكن وترتيب القائمة، وما نستخدم ملفات تعريف إعلانية أو أدوات تتبّع من جهات ثانية.",
    ] },
    { h: "11. التواصل والتغييرات", p: [
      "لأي سؤال أو طلب يخص بياناتك، استخدم زر «بلّغ عن مشكلة» داخل المنصة، ونرد عليك في أقرب وقت.",
      "إذا غيّرنا هذي السياسة بشكل مهم، نطلب منك توافق عليها مرة ثانية داخل المنصة قبل ما تكمل.",
    ] },
  ],
};

const en: LegalDoc = {
  title: "Privacy policy",
  updated: "Last updated: 17 December 2026",
  intro: "Your privacy matters to us. This page explains what data we collect, why, where it is kept, who can see it and your rights over it, in line with Saudi Arabia's Personal Data Protection Law.",
  sections: [
    { h: "1. Who we are", p: [
      "This is an independent study platform, not tied to any university or school. We are responsible for the data you add to it.",
    ] },
    { h: "2. What we collect", p: [
      "Account data: your name and username, your email if you sign in with Google, when the account was created and when you last signed in.",
      "What you add: your subjects, files, recordings, notes, notebooks, timetable, tasks, study sessions, your explanations in \"Explain it your way\", and your \"My look\" settings, including your university's name and logo if you add them (shown to you only).",
      "Usage data: how many AI requests you make and of what kind, audio minutes and storage used, to apply your plan's limits and show you your usage.",
      "Technical data: browser and device type and page errors, to fix problems; and a random device ID, stored hashed, so the free trial is once per device.",
      "Support requests: when you report a problem or ask to recover your account, we keep what you write and the contact you give.",
      "We don't collect your national ID or your bank card details.",
    ] },
    { h: "3. Why we use it", p: [
      "To run the platform for you: saving your study, summarising your files, making quizzes, counting your points and reminding you of dates.",
      "To protect your account, prevent abuse and apply plan limits.",
      "To answer your requests and check the account is yours when you ask to recover it.",
      "We don't sell your data, use it for ads, or share it with anyone except the service providers below, as far as needed to run the platform, or a competent authority when the law requires it.",
    ] },
    { h: "4. Where your data is kept and who processes it", p: [
      "Your account and study data in Google Firebase, in the Dammam region (me-central2).",
      "Files and recordings you upload in Supabase Storage, each one private to your account and opened only through a temporary link.",
      "The site is hosted on Vercel, which logs IP addresses and page requests for security and operation.",
      "When you ask the assistant to summarise, explain, assess or transcribe, the text or file is sent to Google Gemini to process it. On Gemini's free tier Google may use what is sent to improve its services, so don't send sensitive personal information to the assistant.",
      "Some of these services process data outside Saudi Arabia. By using the platform you agree to this transfer as far as needed to provide the service.",
    ] },
    { h: "5. Who can see your data", p: [
      "Only you see your subjects, files and notes.",
      "The platform's owner and the moderators they appoint see your name, username, plan and usage numbers, and can review support requests. They don't open your files or notes unless you ask them to, to solve a problem.",
    ] },
    { h: "6. Your rights", p: [
      "You may know what we keep about you, see it, correct it, download a copy, delete it, and withdraw your consent at any time.",
      "From \"My account\" you can download all your data in one file with links to your files, or delete your whole account.",
      "Withdrawing consent means you can't keep using the platform, because running it needs this data.",
    ] },
    { h: "7. How long we keep it", p: [
      "As long as your account exists.",
      "When a paid plan ends you go back to the free plan and keep all your data and files. If your files are larger than the free plan's storage, you can open and delete them, but not upload new ones until there is room.",
      "If you delete your account your data and files are removed from our systems at once, and may stay in our providers' backups for up to 30 days.",
      "Support and recovery requests are deleted once we've dealt with them.",
    ] },
    { h: "8. Security", p: [
      "Connections are encrypted, each student can reach only their own data, and your recovery code is stored only in hashed form.",
      "You can change your password and sign out of all devices from \"My account\".",
      "No system is 100% secure. Use a strong password and never share it; our team will never ask for your password.",
      "If a breach affects your data, we will tell you and the competent authority as the law requires.",
    ] },
    { h: "9. Age", p: [
      "The platform is for people aged 18 or older. If we learn an account belongs to someone younger, we close it and delete its data.",
    ] },
    { h: "10. Storage on your device", p: [
      "We keep simple settings in your browser, such as language, dark mode and menu layout. We don't use advertising cookies or third-party trackers.",
    ] },
    { h: "11. Contact and changes", p: [
      "For any question or request about your data, use the \"Report a problem\" button inside the platform and we'll reply as soon as we can.",
      "If we change this policy in an important way, we'll ask you to agree again inside the platform before you continue.",
    ] },
  ],
};

export default function Privacy() {
  return <LegalPage doc={{ ar, en }} />;
}
