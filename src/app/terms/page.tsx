"use client";

import { LegalPage, type LegalDoc } from "@/components/LegalPage";

const ar: LegalDoc = {
  title: "شروط الاستخدام",
  updated: "آخر تحديث: 17 ديسمبر 2026",
  intro: "تمثّل هذه الشروط اتفاقًا بينك وبين منصة الطالب. وبإنشائك حسابًا أو استخدامك المنصة فإنك توافق عليها وعلى سياسة الخصوصية. وإن لم توافق عليها فلا تستخدم المنصة.",
  sections: [
    { h: "1. المنصة", p: [
      "منصة الطالب منصة دراسية مستقلة لجميع الطلاب، لا تتبع أي جامعة أو جهة تعليمية ولا تمثّلها.",
      "المنصة أداة مساعدة على المذاكرة، ولا تغني عن المحاضرات والمراجع الرسمية وتوجيهات أستاذك وجهتك التعليمية.",
    ] },
    { h: "2. العمر والأهلية", p: [
      "يُشترط أن يكون عمرك 18 عامًا أو أكثر لإنشاء حساب، وبموافقتك على هذه الشروط تقرّ ببلوغك هذا العمر.",
      "إذا تبيّن لنا أن الحساب يعود لمن هو دون ذلك، نوقفه ونحذف بياناته.",
    ] },
    { h: "3. حسابك", p: [
      "أنت مسؤول عن حسابك وكلمة المرور ورمز الاسترجاع، وعن كل ما يجري في حسابك.",
      "لكل شخص حساب واحد، ولا يجوز مشاركته أو بيعه أو نقله إلى غيرك.",
      "إذا اشتبهت في دخول أحد إلى حسابك، فغيّر كلمة المرور وسجّل الخروج من جميع الأجهزة من صفحة «حسابي»، ثم أبلغنا.",
      "لاسترجاع الحساب دون رمز، نطلب منك معلومات تثبت ملكيتك له، ويحق لنا رفض الطلب إذا تعذّر التحقق.",
    ] },
    { h: "4. الذكاء الاصطناعي قد يخطئ", p: [
      "تُنشأ الملخصات والاختبارات والشروحات والتقييمات والتفريغ الصوتي والإجابات آليًا بالذكاء الاصطناعي، وقد تتضمن أخطاء أو معلومات ناقصة أو قديمة أو غير دقيقة، وإن بدت واثقة.",
      "استخدمها للمراجعة والفهم فقط، وتحقّق دائمًا من المعلومات المهمة من محاضراتك ومراجعك الرسمية. وأنت المسؤول عن قراراتك وعن كل ما تسلّمه أو تعتمد عليه.",
      "المساعد ليس طبيبًا ولا محاميًا ولا مستشارًا ماليًا، وإجاباته ليست استشارة مهنية.",
    ] },
    { h: "5. محتواك", p: [
      "تبقى الملفات والملاحظات التي ترفعها ملكًا لك، وتمنحنا إذنًا محدودًا لحفظها ومعالجتها وإرسالها إلى مزوّدي الخدمة لغرض تقديم المنصة فقط.",
      "تقرّ بأن لك الحق في رفع كل محتوى ترفعه، فلا ترفع محتوى محميًا بحقوق النشر دون إذن، ولا بيانات شخصية لغيرك، ولا محتوى مخالفًا للأنظمة أو مسيئًا.",
      "يحق لنا حذف أي محتوى مخالف.",
    ] },
    { h: "6. الاستخدام المحظور", p: [
      "الغش في الاختبارات أو الواجبات بما يخالف أنظمة جهتك التعليمية.",
      "محاولة الوصول إلى حسابات الآخرين أو بياناتهم، أو اختراق المنصة أو تعطيلها أو تحميلها فوق طاقتها.",
      "محاولة التحايل على الذكاء الاصطناعي أو على حدود الباقات، كإخفاء أوامر داخل الملفات، أو فتح حسابات متعددة، أو استخدام برامج آلية.",
      "إعادة بيع المنصة أو خدماتها، أو نسخ تصميمها أو محتواها لأغراض تجارية.",
      "أي استخدام يخالف أنظمة المملكة العربية السعودية.",
    ] },
    { h: "7. الباقات والحدود والدفع", p: [
      "تتوفر باقة مجانية وباقات مدفوعة، ولكل باقة حدود لطلبات الذكاء الاصطناعي (حد يتجدد كل 5 ساعات وحد أسبوعي)، ولدقائق الصوت، ولمساحة التخزين. وتفاصيلها في صفحة «الباقات» وقد تتغير، ونبلغك قبل أي تغيير يقلّل حدود باقة دفعت ثمنها.",
      "يمكنك متابعة استهلاكك وما تبقّى من حدودك في أي وقت من صفحة «استهلاكي».",
      "قد نعدّل حدود حساب بعينه بالزيادة (مكافأةً أو تعويضًا) أو بالنقصان (عند إساءة الاستخدام أو مخالفة هذه الشروط)، ونبلغك بأي تعديل على حسابك داخل المنصة.",
      "تُمنح التجربة المجانية للباقة المدفوعة مرة واحدة لكل شخص وجهاز.",
      "الأسعار بالريال السعودي، والسعر بالدولار للإيضاح فقط. ويبدأ الاشتراك بعد تأكيد استلام الدفع.",
      "إذا تعذّر عليك استخدام الباقة بسبب خلل من جهتنا، فتواصل معنا خلال 7 أيام من الدفع لنعيد إليك المبلغ أو نمدّد باقتك. وفيما عدا ذلك لا تُسترد المبالغ المدفوعة بعد بدء الباقة، ما لم تنص الأنظمة على خلاف ذلك.",
      "عند انتهاء الباقة تعود إلى الباقة المجانية وتبقى بياناتك.",
      "أكواد الخصم والهدايا شخصية، ويحق لنا إلغاء أي كود استُخدم بطريقة مخالفة.",
      "برنامج دعوة الأصدقاء: إذا سجّل صديق من رابط دعوتك خلال 3 أيام ثم اشترك في باقة مدفوعة، تُضاف إلى حسابك 7 أيام مجانية مرة واحدة عن كل صديق. ولا تُحتسب الحسابات الوهمية أو المكررة، ويحق لنا إلغاء المكافأة عند إساءة استخدام البرنامج، وتعديله أو إيقافه مع إبلاغك.",
    ] },
    { h: "8. حدود المسؤولية", p: [
      "نقدّم المنصة «كما هي» و«حسب المتاح»، دون أي ضمان بخلوّها من الأخطاء أو استمرار عملها دون انقطاع، أو بصحة نتائج الذكاء الاصطناعي أو ملاءمتها لغرضك.",
      "في الحدود التي تسمح بها الأنظمة، لا نتحمّل أي مسؤولية عن: درجاتك أو نتائجك الدراسية، أو القرارات التي تتخذها بناءً على محتوى المنصة، أو أخطاء الذكاء الاصطناعي، أو فقدان البيانات أو الملفات (احتفظ دائمًا بنسخة من ملفاتك المهمة)، أو أي ضرر غير مباشر.",
      "وفي جميع الأحوال، لا تتجاوز مسؤوليتنا القصوى المبلغ الذي دفعته لنا خلال الأشهر الثلاثة الأخيرة.",
      "لا نتحمّل مسؤولية توقف خدمات المزوّدين الخارجيين (مثل Google وSupabase وVercel)، أو أي ظرف خارج عن إرادتنا.",
    ] },
    { h: "9. إيقاف الحساب وإنهاؤه", p: [
      "يمكنك حذف حسابك في أي وقت من صفحة «حسابي».",
      "يحق لنا إيقاف أي حساب يخالف هذه الشروط أو حذفه أو تقييد استخدامه، مع إشعارك متى أمكن ذلك.",
    ] },
    { h: "10. التوفر والتعديلات", p: [
      "نسعى إلى إتاحة المنصة على الدوام، وقد تتوقف للصيانة أو لأسباب فنية، وقد نضيف ميزات أو نعدّلها أو نوقفها.",
      "إذا أجرينا تعديلًا جوهريًا على هذه الشروط، نطلب موافقتك عليه مجددًا داخل المنصة قبل المتابعة.",
    ] },
    { h: "11. النظام المطبّق", p: [
      "تخضع هذه الشروط لأنظمة المملكة العربية السعودية، وتختص الجهات القضائية في المملكة بالنظر في أي نزاع ينشأ عنها.",
    ] },
    { h: "12. التواصل", p: [
      "لأي استفسار عن هذه الشروط، استخدم زر «بلّغ عن مشكلة» داخل المنصة.",
    ] },
  ],
};

const en: LegalDoc = {
  title: "Terms of use",
  updated: "Last updated: 17 December 2026",
  intro: "These terms are an agreement between you and the platform. By creating an account or using the platform you agree to them and to the privacy policy. If you don't agree, don't use the platform.",
  sections: [
    { h: "1. The platform", p: [
      "This is an independent study platform for every student. It is not tied to, and does not represent, any university or school.",
      "It is a study aid and doesn't replace your lectures, official sources, or the instructions of your teachers and school.",
    ] },
    { h: "2. Age and eligibility", p: [
      "You must be 18 or older to create an account. By agreeing to these terms you confirm you are.",
      "If we learn an account belongs to someone younger, we close it and delete its data.",
    ] },
    { h: "3. Your account", p: [
      "You are responsible for your account, your password and your recovery code, and for everything done with your account.",
      "One account per person; don't share, sell or transfer it.",
      "If you think someone got into your account, change your password and sign out of all devices from \"My account\", and tell us.",
      "To recover an account without a code, we ask for details that show it is yours. We may refuse if we can't confirm it.",
    ] },
    { h: "4. AI can be wrong", p: [
      "Summaries, quizzes, explanations, feedback, transcripts and answers are generated by AI and can contain mistakes, gaps, outdated or inaccurate information, even when they sound sure.",
      "Use them to review and understand only, and always check what matters against your lectures and official sources. You are responsible for your decisions and for anything you submit or rely on.",
      "The assistant is not a doctor, lawyer or financial adviser, and its answers are not professional advice.",
    ] },
    { h: "5. Your content", p: [
      "Files and notes you upload stay yours. You give us a limited permission to store, process and send them to our service providers only to provide the platform.",
      "You confirm you have the right to upload what you upload. Don't upload copyrighted material without permission, other people's personal data, or content that is unlawful or offensive.",
      "We may remove content that breaks these terms.",
    ] },
    { h: "6. What is not allowed", p: [
      "Cheating on exams or assignments against your school's rules.",
      "Trying to reach other people's accounts or data, or to break into, disrupt or overload the platform.",
      "Trying to get around the AI's rules or plan limits, for example by hiding instructions in files, opening many accounts, or using bots.",
      "Reselling the platform or its services, or copying its design or content for commercial use.",
      "Any use against the laws of the Kingdom of Saudi Arabia.",
    ] },
    { h: "7. Plans, limits and payment", p: [
      "There is a free plan and paid plans. Each plan has limits on AI requests (one that renews every 5 hours and a weekly one), audio minutes and storage. The details are on the \"Plans\" page and may change; we'll tell you before any change that lowers the limits of a plan you paid for.",
      "You can follow your usage and what is left of your limits at any time on the \"My usage\" page.",
      "We may change a specific account's limits up (as a reward or to make up for a problem) or down (for misuse or breaking these terms), and we tell you inside the platform about any change to your account.",
      "The paid plan's free trial is once per person and device.",
      "Prices are in Saudi riyals; the dollar price is shown for reference only. A subscription starts once we confirm the payment arrived.",
      "If you can't use your plan because of a fault on our side, contact us within 7 days of paying and we'll refund you or extend your plan. Otherwise payments are not refunded once the plan has started, unless the law says otherwise.",
      "When a plan ends you go back to the free plan and keep your data.",
      "Discount and gift codes are personal, and we may cancel a code used against these terms.",
      "Invite a friend: if a friend signs up from your invite link within 3 days and then takes a paid plan, your account gets 7 free days, once per friend. Fake or duplicate accounts don't count; we may cancel a reward when the programme is misused, and may change or stop it after telling you.",
    ] },
    { h: "8. Limitation of liability", p: [
      "We provide the platform \"as is\" and \"as available\", without any promise that it is free of errors or always available, or that AI results are correct or fit your purpose.",
      "As far as the law allows, we are not responsible for: your grades or study results, decisions you make based on the platform's content, AI mistakes, loss of data or files (always keep a copy of important files), or any indirect harm.",
      "In any case, our total liability is limited to what you paid us in the last 3 months.",
      "We are not responsible for outages of outside providers (such as Google, Supabase and Vercel) or anything beyond our control.",
    ] },
    { h: "9. Suspension and ending", p: [
      "You can delete your account at any time from \"My account\".",
      "We may suspend, limit or delete accounts that break these terms, telling you where possible.",
    ] },
    { h: "10. Availability and changes", p: [
      "We aim to keep the platform available, but there may be outages for maintenance or technical reasons, and we may add, change or stop features.",
      "If we change these terms in an important way, we'll ask you to agree again inside the platform before you continue.",
    ] },
    { h: "11. Governing law", p: [
      "These terms are governed by the laws of the Kingdom of Saudi Arabia, and its courts have jurisdiction over any dispute.",
    ] },
    { h: "12. Contact", p: [
      "For any question about these terms, use the \"Report a problem\" button inside the platform.",
    ] },
  ],
};

export default function Terms() {
  return <LegalPage doc={{ ar, en }} />;
}
