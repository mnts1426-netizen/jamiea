"use client";

import { LegalPage, type LegalDoc } from "@/components/LegalPage";

const ar: LegalDoc = {
  title: "سياسة الخصوصية",
  updated: "آخر تحديث: 17 ديسمبر 2026",
  intro: "نولي خصوصيتك عناية كبيرة. توضّح هذه الصفحة البيانات التي نجمعها، وأسباب جمعها، وأماكن حفظها، ومن يطّلع عليها، وحقوقك المتعلقة بها، وفقًا لنظام حماية البيانات الشخصية في المملكة العربية السعودية.",
  sections: [
    { h: "1. من نحن", p: [
      "منصة الطالب منصة دراسية مستقلة، لا تتبع أي جامعة أو جهة تعليمية. ونحن المسؤولون عن البيانات التي تضيفها إلى المنصة.",
    ] },
    { h: "2. البيانات التي نجمعها", p: [
      "بيانات الحساب: اسمك واسم المستخدم، وبريدك الإلكتروني إذا سجّلت بحساب Google، وتاريخ إنشاء الحساب وآخر دخول.",
      "ما تضيفه بنفسك: موادك وملفاتك وتسجيلاتك الصوتية وملاحظاتك ودفاترك وجدولك ومهامك وجلسات المذاكرة وشروحاتك في «اشرحها بأسلوبك»، وإعدادات «مظهري» ومنها اسم جامعتك وشعارها إن أضفتهما (ولا يظهران إلا لك).",
      "بيانات الاستخدام: عدد طلبات الذكاء الاصطناعي ونوعها، ودقائق الصوت، ومساحة التخزين، وذلك لتطبيق حدود باقتك وعرض استهلاكك.",
      "البيانات التقنية: نوع المتصفح والجهاز وأخطاء الصفحات، لإصلاح المشكلات. ومعرّف عشوائي للجهاز نحفظه مشفّرًا لضمان أن التجربة المجانية تُمنح مرة واحدة لكل جهاز.",
      "طلبات الدعم: عند الإبلاغ عن مشكلة أو طلب استرجاع الحساب، نحفظ ما تكتبه ووسيلة التواصل التي تزوّدنا بها.",
      "لا نجمع رقم هويتك، ولا بيانات بطاقتك المصرفية.",
    ] },
    { h: "3. أغراض الاستخدام", p: [
      "تشغيل المنصة لك: حفظ دراستك، وتلخيص ملفاتك، وإعداد الاختبارات، واحتساب نقاطك، وتذكيرك بمواعيدك.",
      "حماية حسابك، ومنع إساءة الاستخدام، وتطبيق حدود الباقات.",
      "الرد على طلباتك، والتحقق من ملكيتك للحساب عند طلب استرجاعه.",
      "لا نبيع بياناتك، ولا نستخدمها لأغراض إعلانية، ولا نشاركها مع أي طرف سوى مزوّدي الخدمة المذكورين أدناه وبالقدر اللازم لتشغيل المنصة، أو عند طلب جهة رسمية مختصة وفقًا للأنظمة.",
      "عند مشاركتك اختبارًا أو بطاقات برابط، تُحفظ نسخة من محتواها فقط دون اسمك، ويستطيع فتحها كل من لديه الرابط. وعند انضمامك إلى تحدٍّ مباشر، يظهر اسمك ونقاطك للمشاركين في ذلك التحدي فقط، ويُحذف التحدي تلقائيًّا خلال أيام من انتهائه.",
      "عند إضافتك رابط صفحة إنترنت أو فيديو يوتيوب مصدرًا، يجلب خادمنا محتوى الصفحة العام، ويحلّل Google Gemini الفيديو، ويُحفظ النص الناتج في حسابك فقط.",
      "رقم الجوال اختياري، ويُحفظ في إعداداتك الخاصة، ولا يطّلع عليه إلا فريق المنصة للتواصل معك بشأن اشتراكك أو استرجاع حسابك. وعند تسجيل صديق من رابط دعوتك نحفظ أنه جاء عن طريقك لاحتساب مكافأتك، دون أن نطلعك على بياناته.",
    ] },
    { h: "4. أماكن حفظ البيانات والجهات التي تعالجها", p: [
      "يُحفظ الحساب والبيانات الدراسية في Google Firebase، في منطقة الدمام (me-central2).",
      "تُحفظ الملفات والتسجيلات التي ترفعها في Supabase Storage، وكل ملف خاص بحسابك ولا يُفتح إلا برابط مؤقت.",
      "يُحفظ أصل كل ملف ترفعه على جهازك أيضًا. وتبقى النسخة السحابية يومين تقريبًا (وحتى أسبوعين للتسجيل الذي لم يُفرَّغ)، ثم تُحذف ويبقى نص الملف المستخرج محفوظًا في حسابك لتعمل عليه أدوات المذاكرة من أي جهاز، ويُفتح الأصل من الجهاز الذي رفعته منه. أما الصور والملفات الممسوحة ضوئيًا التي لا نص فيها فتبقى في السحابة.",
      "الموقع مستضاف على Vercel، التي تسجّل عنوان IP وطلبات الصفحات لأغراض الأمان والتشغيل.",
      "عندما تطلب من المساعد تلخيصًا أو شرحًا أو تقييمًا أو تفريغًا صوتيًا، يُرسَل النص أو الملف إلى خدمة Google Gemini لمعالجته. وفي الخطة المجانية من Gemini قد تستخدم Google المحتوى المرسَل لتحسين خدماتها؛ لذا لا ترسل إلى المساعد معلومات شخصية حساسة.",
      "تعالج بعض هذه الخدمات البيانات خارج المملكة، وباستخدامك المنصة فإنك توافق على هذا النقل بالقدر اللازم لتقديم الخدمة.",
    ] },
    { h: "5. من يطّلع على بياناتك", p: [
      "لا يطّلع على موادك وملفاتك وملاحظاتك أحد غيرك.",
      "يطّلع مالك المنصة والمشرفون الذين يعيّنهم على اسمك واسم المستخدم وباقتك وأرقام استهلاكك وآخر نشاط لك، وعلى أعداد ما أنشأته (المواد والملفات وحجمها والبطاقات والملخصات والاختبارات ودقائق التركيز) دون محتواها، ويمكنهم مراجعة طلبات الدعم وتعديل حدود حسابك مع إشعارك بذلك داخل المنصة. ولا يفتحون ملفاتك أو ملاحظاتك إلا إذا طلبت ذلك لحل مشكلة.",
    ] },
    { h: "6. حقوقك", p: [
      "يحق لك معرفة ما نحفظه عنك، والاطلاع على بياناتك وتصحيحها، والحصول على نسخة منها، وحذفها، وسحب موافقتك في أي وقت.",
      "يمكنك من صفحة «حسابي» تنزيل جميع بياناتك في ملف واحد مع روابط لملفاتك، أو حذف حسابك نهائيًا.",
      "يترتب على سحب الموافقة عدم قدرتك على مواصلة استخدام المنصة، لأن تشغيلها يتطلب هذه البيانات.",
    ] },
    { h: "7. مدة الاحتفاظ", p: [
      "نحتفظ ببياناتك ما دام حسابك قائمًا.",
      "إذا انتهت باقتك المدفوعة تعود إلى الباقة المجانية وتبقى جميع بياناتك وملفاتك. وإذا تجاوزت ملفاتك مساحة الباقة المجانية، يمكنك فتحها والحذف منها، ولا يمكنك رفع ملفات جديدة حتى تتوفر مساحة كافية.",
      "إذا حذفت حسابك تُحذف بياناتك وملفاتك من أنظمتنا فورًا، وقد تبقى في النسخ الاحتياطية لدى المزوّدين مدة أقصاها 30 يومًا.",
      "نحذف طلبات الدعم والاسترجاع بعد الانتهاء منها.",
    ] },
    { h: "8. الأمان", p: [
      "الاتصال بالمنصة مشفّر، ولا يستطيع أي طالب الوصول إلا إلى بياناته، ولا يُحفظ رمز الاسترجاع لدينا إلا مشفّرًا.",
      "يمكنك تغيير كلمة المرور وتسجيل الخروج من جميع الأجهزة من صفحة «حسابي».",
      "لا يوجد نظام آمن تمامًا؛ فاستخدم كلمة مرور قوية ولا تشاركها مع أحد، علمًا بأن فريقنا لا يطلب منك كلمة مرورك أبدًا.",
      "إذا وقع تسريب يمس بياناتك، نبلغك ونبلغ الجهة المختصة وفقًا للأنظمة.",
    ] },
    { h: "9. العمر", p: [
      "المنصة مخصّصة لمن بلغ 18 عامًا فأكثر. وإذا تبيّن لنا أن الحساب يعود لمن هو دون ذلك، نوقفه ونحذف بياناته.",
    ] },
    { h: "10. التخزين في جهازك", p: [
      "نحفظ في متصفحك إعدادات بسيطة مثل اللغة والوضع الداكن وترتيب القائمة وآخر ما فتحته من ملخصات وبطاقات، ولا نستخدم ملفات تعريف إعلانية أو أدوات تتبّع تابعة لجهات أخرى.",
    ] },
    { h: "11. التواصل والتعديلات", p: [
      "لأي استفسار أو طلب يتعلق ببياناتك، استخدم زر «بلّغ عن مشكلة» داخل المنصة، وسنرد عليك في أقرب وقت.",
      "إذا أجرينا تعديلًا جوهريًا على هذه السياسة، نطلب موافقتك عليه مجددًا داخل المنصة قبل المتابعة.",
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
      "When you share a quiz or flashcards by link, we keep a copy of their content only, without your name, and anyone with the link can open it. When you join a live challenge, your name and score are shown only to the players in that challenge, and the challenge is deleted on its own within days of ending.",
      "When you add a web page or YouTube video as a source, our server fetches the public page, Google Gemini reads the video, and the resulting text is saved in your account only.",
      "Your mobile number is optional, kept in your private settings, and seen only by the platform team to reach you about your plan or account recovery. When a friend signs up from your invite link we record that they came through you to count your reward, without showing you their details.",
    ] },
    { h: "4. Where your data is kept and who processes it", p: [
      "Your account and study data in Google Firebase, in the Dammam region (me-central2).",
      "Files and recordings you upload in Supabase Storage, each one private to your account and opened only through a temporary link.",
      "The original of each file you upload is also kept on your device. The cloud copy stays for about two days (up to two weeks for a recording not yet transcribed), then it is deleted and the file's extracted text stays in your account, so the study tools work on it from any device; the original opens on the device you uploaded it from. Pictures and scanned files with no text stay in the cloud.",
      "The site is hosted on Vercel, which logs IP addresses and page requests for security and operation.",
      "When you ask the assistant to summarise, explain, assess or transcribe, the text or file is sent to Google Gemini to process it. On Gemini's free tier Google may use what is sent to improve its services, so don't send sensitive personal information to the assistant.",
      "Some of these services process data outside Saudi Arabia. By using the platform you agree to this transfer as far as needed to provide the service.",
    ] },
    { h: "5. Who can see your data", p: [
      "Only you see your subjects, files and notes.",
      "The platform's owner and the moderators they appoint see your name, username, plan, usage numbers and last activity, and counts of what you have made (subjects, files and their size, cards, summaries, quizzes, focus minutes) without their content. They can review support requests and change your account's limits, and you are told of any such change inside the platform. They don't open your files or notes unless you ask them to, to solve a problem.",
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
