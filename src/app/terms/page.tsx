"use client";

import { LegalPage, type LegalDoc } from "@/components/LegalPage";

const ar: LegalDoc = {
  title: "شروط الاستخدام",
  updated: "آخر تحديث: 17 ديسمبر 2026",
  intro: "هذي الشروط اتفاق بينك وبين منصة الطالب. بإنشاء حسابك أو استخدامك للمنصة أنت توافق عليها وعلى سياسة الخصوصية. إذا ما توافق، لا تستخدم المنصة.",
  sections: [
    { h: "1. المنصة", p: [
      "منصة الطالب منصة دراسية مستقلة لكل الطلاب، وما تتبع أي جامعة أو جهة تعليمية، وما تمثّل أي جهة منها.",
      "المنصة أداة مساعدة للمذاكرة، وما تغني عن المحاضرات والمراجع الرسمية وتعليمات أستاذك وجهتك التعليمية.",
    ] },
    { h: "2. العمر والأهلية", p: [
      "لازم يكون عمرك 18 سنة أو أكثر عشان تسوي حساب. بموافقتك على هذي الشروط تأكد إنك بلغت هذا العمر.",
      "إذا عرفنا إن الحساب لشخص أصغر، نوقفه ونحذف بياناته.",
    ] },
    { h: "3. حسابك", p: [
      "أنت مسؤول عن حسابك وكلمة المرور ورمز الاسترجاع، وعن كل اللي يصير في حسابك.",
      "حساب واحد لكل شخص، وما يصير تشاركه أو تبيعه أو تنقله لأحد.",
      "إذا حسّيت إن أحد دخل حسابك، غيّر كلمة المرور وسجّل الخروج من كل الأجهزة من صفحة «حسابي»، وبلّغنا.",
      "لاسترجاع الحساب بدون رمز، نطلب منك معلومات تثبت إنه لك. لنا الحق نرفض الطلب إذا ما قدرنا نتأكد.",
    ] },
    { h: "4. الذكاء الاصطناعي: قد يخطئ", p: [
      "الملخصات والاختبارات والشروحات والتقييمات والتفريغ الصوتي والإجابات تُنشأ آليًا بالذكاء الاصطناعي، وقد يكون فيها أخطاء أو معلومات ناقصة أو قديمة أو غير دقيقة، حتى لو بدت واثقة.",
      "استخدمها للمراجعة والفهم بس، وتحقق دايم من المعلومات المهمة من محاضراتك ومراجعك الرسمية. أنت المسؤول عن قراراتك وعن أي شي تسلّمه أو تعتمد عليه.",
      "المساعد مو طبيب ولا محامي ولا مستشار مالي، وإجاباته مو نصيحة مهنية.",
    ] },
    { h: "5. محتواك", p: [
      "الملفات والملاحظات اللي ترفعها تبقى ملكك. تعطينا إذن محدود نحفظها ونعالجها ونرسلها لمزوّدي الخدمة بس عشان نقدّم لك المنصة.",
      "أنت تأكد إن عندك الحق ترفع أي محتوى ترفعه. لا ترفع محتوى محمي بحقوق نشر بدون إذن، أو بيانات شخصية لغيرك، أو محتوى مخالف للأنظمة أو مسيء.",
      "لنا الحق نحذف أي محتوى مخالف.",
    ] },
    { h: "6. الاستخدام الممنوع", p: [
      "الغش في الاختبارات أو الواجبات بما يخالف أنظمة جهتك التعليمية.",
      "محاولة الوصول لحسابات أو بيانات غيرك، أو اختراق المنصة أو تعطيلها أو تحميلها فوق طاقتها.",
      "محاولة التحايل على الذكاء الاصطناعي أو على حدود الباقات، مثل إخفاء أوامر داخل الملفات، أو فتح حسابات كثيرة، أو استخدام برامج آلية.",
      "إعادة بيع المنصة أو خدماتها، أو نسخ تصميمها أو محتواها لأغراض تجارية.",
      "أي استخدام مخالف لأنظمة المملكة العربية السعودية.",
    ] },
    { h: "7. الباقات والحدود والدفع", p: [
      "فيه باقة مجانية وباقات مدفوعة، ولكل باقة حدود لطلبات الذكاء الاصطناعي (حد يتجدد كل 5 ساعات وحد أسبوعي) ودقائق الصوت ومساحة التخزين. التفاصيل في صفحة «الباقات» وقد تتغيّر، ونبلّغك قبل أي تغيير يقلّل حدود باقة دفعت لها.",
      "التجربة المجانية للباقة المدفوعة مرة وحدة لكل شخص وجهاز.",
      "الأسعار بالريال السعودي، والسعر بالدولار للتوضيح بس. أي اشتراك يبدأ بعد ما نأكد استلام الدفع.",
      "إذا ما قدرت تستخدم الباقة بسبب خلل من جهتنا، تواصل معنا خلال 7 أيام من الدفع ونرجّع لك المبلغ أو نمدّد باقتك. غير كذا المبالغ المدفوعة ما ترجع بعد بداية الباقة، إلا إذا نص النظام على غير كذا.",
      "إذا انتهت الباقة ترجع للمجانية وتبقى بياناتك.",
      "أكواد الخصم والهدايا شخصية، ولنا الحق نلغي أي كود انستخدم بطريقة مخالفة.",
    ] },
    { h: "8. حدود المسؤولية", p: [
      "نقدّم المنصة «كما هي» و«حسب المتاح»، بدون أي ضمان إنها تكون خالية من الأخطاء أو تشتغل دايمًا بدون انقطاع، أو إن نتائج الذكاء الاصطناعي صحيحة أو مناسبة لغرضك.",
      "بالقدر اللي يسمح فيه النظام، ما نتحمّل أي مسؤولية عن: درجاتك أو نتائجك الدراسية، أو قرارات اتخذتها بناءً على محتوى المنصة، أو أخطاء الذكاء الاصطناعي، أو فقدان بيانات أو ملفات (احتفظ دايم بنسخة من ملفاتك المهمة)، أو أي ضرر غير مباشر.",
      "في كل الأحوال، أقصى مسؤولية علينا ما تتجاوز المبلغ اللي دفعته لنا في آخر 3 شهور.",
      "ما نتحمّل مسؤولية توقف خدمات المزوّدين الخارجيين (مثل Google وSupabase وVercel) أو أي ظرف خارج عن سيطرتنا.",
    ] },
    { h: "9. إيقاف الحساب وإنهاؤه", p: [
      "تقدر تحذف حسابك في أي وقت من صفحة «حسابي».",
      "لنا الحق نوقف أو نحذف أي حساب يخالف هذي الشروط، أو نحد من استخدامه، مع إشعارك إذا أمكن.",
    ] },
    { h: "10. التوفر والتغييرات", p: [
      "نسعى تكون المنصة متاحة دايمًا، بس قد يصير توقف للصيانة أو لأسباب فنية، وقد نضيف ميزات أو نغيّرها أو نوقفها.",
      "إذا غيّرنا هذي الشروط بشكل مهم، نطلب منك توافق عليها مرة ثانية داخل المنصة قبل ما تكمل.",
    ] },
    { h: "11. النظام المطبّق", p: [
      "تخضع هذي الشروط لأنظمة المملكة العربية السعودية، وأي خلاف تختص فيه الجهات القضائية في المملكة.",
    ] },
    { h: "12. التواصل", p: [
      "لأي سؤال عن هذي الشروط، استخدم زر «بلّغ عن مشكلة» داخل المنصة.",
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
      "The paid plan's free trial is once per person and device.",
      "Prices are in Saudi riyals; the dollar price is shown for reference only. A subscription starts once we confirm the payment arrived.",
      "If you can't use your plan because of a fault on our side, contact us within 7 days of paying and we'll refund you or extend your plan. Otherwise payments are not refunded once the plan has started, unless the law says otherwise.",
      "When a plan ends you go back to the free plan and keep your data.",
      "Discount and gift codes are personal, and we may cancel a code used against these terms.",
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
