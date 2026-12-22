# قرارات التصميم

سجل لكل قرار مهم، مع السبب. الأحدث فوق.

## 2026-12-16: منصة عامة بدون اسم جامعة

- شلنا اسم جامعة الملك خالد وشعارها من كل المنصة، عشان ما تبان المنصة كأنها تابعة لها أو تستخدم هويتها بدون إذن. صارت "منصة الطالب" لكل الطلاب.
- كل طالب يقدر يضيف اسم جامعته وكليته وشعار خاص فيه، ويظهر له هو بس.
- أي ميزة تختلف بين الجامعات (مثل حساب المعدل من 4 أو من 5) تكون قابلة للاختيار.

## 2026-12-16: تسجيل سهل لفترة التجربة، وألوان المواد

- **التسجيل:** الاسم واسم المستخدم وكلمة المرور فقط، بدون بريد جامعي وبدون انتظار موافقة. الحساب يتفعّل على طول.
  - Firebase يحتاج بريد، فاسم المستخدم ينحفظ داخليًا كـ `username@users.jamiea.app` (ما ينرسل له شي). الطالب ما يشوف هذا.
  - كلمة المرور 6 خانات على الأقل، لأن هذا أقل شي يقبله Firebase.
  - الدخول يقبل اسم المستخدم، أو البريد لحسابات المالك القديمة. زر Google باقي كخيار إضافي.
  - "نسيت كلمة المرور" ما يشتغل لحسابات اسم المستخدم، لأنه ما فيه بريد حقيقي. نرجع له بعد التجربة.
  - **لإرجاع الموافقة بعد التجربة:** `OPEN_TESTING = false` في `src/lib/access.ts`، وفي قواعد Firestore نرجّع شرط الإنشاء إلى `status == 'pending'` فقط.
- **ألوان المواد:** ثمانية ألوان من "معجم الألوان" اللي أرسله صاحب المشروع، معدّلة للتباين. الألوان الأساسية تبقى زي ما هي: هي نفسها مجموعة #240 في المعجم (أبيض طباشيري، أسود، أزرق كوبالت).

## 2026-12-15: نظام التصميم الأول

- **الألوان:** اعتمدها صاحب المشروع (الخلفية `#F2F1EE`، الأساسي `#2F5BFF`، والداكن `#141518` مع أساسي `#6B8CFF`). كل النصوص تحقق تباين 4.5:1 بالوضعين، والأرقام في `design-system.md`.
- **ألوان الحالات:** اخترناها بحيث تنقرأ على البطاقة وعلى خلفيتها الخفيفة بتباين 4.5:1 أو أكثر.
- **ألوان إضافية:** أضفنا `--surface-2` و `--primary-soft` و `--primary-hover`، لأن الجداول والأزرار الثانوية تحتاجها. كلها مشتقة من الألوان المعتمدة.
- **الوضع الداكن:** أول زيارة تتبع الجهاز، وبعدها نحفظ اختيار الطالب. في الإعدادات خيار ثالث "حسب الجهاز".
- **الخط:** IBM Plex Sans Arabic، ثمانية أحجام ثابتة، وتصغر العناوين الكبيرة على الجوال.
- **اسم المنصة:** "منصة الطالب" مؤقتًا، ومحفوظ في مكان واحد (`src/lib/brand.ts`) عشان يتغير بسهولة.
- **الشاشات الحالية:** الأسماء القديمة للألوان (`--acc` و `--ink` وغيرها) صارت تشير للألوان الجديدة، فالشاشات الموجودة أخذت الألوان المعتمدة بدون إعادة كتابة. نحذف الأسماء القديمة بعد ما نعيد تصميم كل الشاشات.
- **ترتيب العمل:** صفحة نظام التصميم أولًا للمراجعة، ثم صفحة الهبوط ولوحة الطالب، ثم باقي الصفحات وحدة وحدة.

## صفحات بتنضاف لاحقًا (من فيديو يوتيوب، باعتماد صاحب المشروع)

- بومودورو مع أصوات مطر وأصوات هادئة، ومذاكرة مع رفيق (study with me).
- وضع فاينمان: بطاقات مراجعة، خرائط ذهنية، و"اشرحها بأسلوبك" والذكاء الاصطناعي يصحح.
- وضع التركيز: ملء الشاشة، عداد لمرات الخروج من الصفحة، ونتيجة تركيز. (موقع الويب ما يقدر يقفل التطبيقات الثانية.)
- دفاتر كتابة بخط اليد لكل مادة، مع الكتابة على ملفات PDF.
- نقاط وأيام متتالية (تحفيز).

## 2026-12-16: الطالب يخصّص التصميم بنفسه

**القرار:** صفحة "مظهري" فيها تصاميم جاهزة وخيارات للّون والخط والحجم والزوايا والخلفية والزجاج والتوهّج، واسم الجامعة والكلية والشعار.
**السبب:** صاحب المشروع طلب أن الطالب يقدر يعدّل التصميم كامل، وأن المنصة تكون بدون اسم جامعة بس الطالب يضيف جامعته وشعاره له هو.
**كيف:** كل خيار سمة `data-*` على `<html>` تغيّر متغيّرات CSS، فما يحتاج أي مكوّن يعرف عن التخصيص. الخطوط تنحمّل من Google Fonts بس لما الطالب يختارها.

## 2026-12-16: صفحة تعريف قبل الدخول، و"اشرحها بأسلوبك"

**صفحة التعريف (`/`):** الزائر يشوف وش المنصة قبل ما يسجّل، مع زر "ابدأ مجانًا" يفتح التسجيل و"تسجيل الدخول" يفتح `/login?mode=signin`. الطالب المسجّل يروح مباشرة للرئيسية. الصورة في أعلى الصفحة مبنية من مكوّنات حقيقية عشان تتبع الوضع الفاتح/الداكن.
**الخصوصية والشروط (`/privacy` و `/terms`):** مكتوبة على نظام حماية البيانات الشخصية السعودي، وتذكر بوضوح أن طلبات المساعد تروح لـ Google Gemini (الخطة المجانية قد تستخدم المحتوى لتحسين خدماتها). لازم يراجعها مختص قانوني قبل الإطلاق التجاري.
**اشرحها بأسلوبك (`/feynman`):** الطالب يشرح موضوع بكلامه لجمهور يختاره (طفل، زميل، أستاذ)، ويقدر يختار ملف من ملفاته كمرجع. `/api/ai/feynman` يرجّع درجة ونقاط صح وناقصة وأخطاء ومصطلحات وشرح أبسط وأسئلة. المحاولات تنحفظ في `users/{uid}/feynman`.

## 2026-12-16: حسابي، أول دخول، البلاغات والإعلانات والأخطاء

- **استرجاع الحساب:** حسابات اسم المستخدم ما لها بريد حقيقي، فالاسترجاع برمز من 16 خانة ينشئه الطالب في `/account`. نخزّن بصمته (SHA-256) بس في `users/{uid}/prefs/recovery`، والرمز يشتغل مرة وحدة، وبعد 8 محاولات غلط يتقفل. `/api/account/recover` يغيّر كلمة المرور بالـ Admin SDK.
- **تنزيل البيانات وحذف الحساب:** `/api/account/export` يجمع كل مجموعات الطالب من الخادم، و `/api/account/delete` يحذف ملفاته من التخزين وكل بياناته وحسابه.
- **أول دخول:** نافذة من 4 خطوات (تعريف، الجامعة اختياري، الشكل، أول خطوة) تطلع مرة وحدة لكل حساب (`prefs/onboarding`).
- **البلاغات والإعلانات والأخطاء:** كلها تمر بالخادم (`/api/feedback`, `/api/announcements`, `/api/errors`) ومجموعاتها `feedback` و `announcements` و `errors` ما يكتبها إلا الخادم، فما احتجنا نغيّر قواعد Firestore. المالك يشوفها في صندوق الوارد أسفل صفحة الإدارة.
- **الأخطاء:** تتجمع حسب الرسالة والصفحة واليوم مع عدّاد، بحد 5 أخطاء لكل تحميل صفحة.
- **التاريخ الهجري:** بتقويم أم القرى من `Intl` (`src/lib/dates.ts`) بجانب الميلادي.
- **عدّاد الذكاء:** الحد اليومي صار في `src/lib/limits.ts` يقرأه الخادم والواجهة.

## 2026-12-16: دفاتري (الكتابة بخط اليد والتعليق على PDF)

- كل دفتر في `users/{uid}/notebooks/{id}`، وحبر كل صفحة مستند مستقل في `users/{uid}/notebookPages/{id}_{n}`، عشان صفحة مزحومة ما توصل حد 1 ميغا لمستند Firestore، وعشان القاعدة الحالية `/{col}/{doc}` تغطيها بدون تعديل.
- الصفحة مقاسها المنطقي 1000 × 1414 (A4) وتتصغّر على الشاشة. الخطوط تنحفظ كنقاط مقرّبة لعُشر.
- الورق يبقى فاتح حتى في الوضع الداكن، مثل الورق الحقيقي، وألوان الحبر قيم ثابتة لأنها تنحفظ مع الخطوط (`PEN_COLORS` في `src/lib/notebooks.ts`).
- أول ما يُستخدم قلم (Apple Pencil أو قلم أندرويد)، الإصبع يصير للتمرير بس (رفض راحة اليد).
- ملفات PDF تنفتح بـ `pdfjs-dist` من رابط موقّع مؤقت، والحبر فوقها لكل صفحة.

## 2026-12-17: الجوال والمتصفحات

- **التنبيهات:** كلها تمر من `notify()` في `src/lib/device.ts` عن طريق `serviceWorker.showNotification`، لأن أندرويد والآيفون يرفضون `new Notification()`. على الآيفون التنبيهات تشتغل بس بعد إضافة المنصة للشاشة الرئيسية، فصفحة التقويم تقول كذا ودليل التثبيت يطلع من الزيارة الثانية.
- **متصفحات التطبيقات** (إنستقرام وتيك توك وسناب...): تنبيه أعلى الصفحة بزر «افتح في Chrome» على أندرويد ونسخ الرابط على الآيفون، لأن Google يرفض الدخول من داخلها.
- **المتصفحات القديمة** (Safari قبل 16.4 وChrome قبل 111): تنبيه مرة وحدة، وبدائل بدون `color-mix` في `globals.css`. ما نقدر ندعمها كامل لأن Tailwind 4 نفسه يحتاج متصفح حديث.
- **عرض المكوّنات (`display`)** لـ `.btn` و`.badge` و`.alert` وغيرها صار داخل `@layer components`، عشان `hidden` و`sm:inline-flex` من Tailwind تشتغل عليها.
- **الشاشات بالنوتش:** `viewport-fit=cover` مع حواف `env(safe-area-inset-*)` للشريط السفلي والنوافذ ووضع التركيز.
- **الأصوات:** تبقى مصنوعة في المتصفح (بدون ملفات ولا تكلفة)، بس بطبقات: خلفية ثابتة وتفاصيل قريبة يمين ويسار وصدى غرفة. على الآيفون نطلب `audioSession.type = "playback"` عشان تشتغل حتى مع زر الصامت.
- **القائمة الطويلة:** أقسامها تنطوي (محفوظ في الجهاز)، و«التنظيم» و«الأداء» مطويين من البداية، والقسم المطوي يبقى يعرض الصفحة المفتوحة.
- **ملفاتي وملخصاتي واختباراتي:** صفحات تجمع من كل المواد، وكل صف يفتح المادة على التبويب الصح (`?tab=`).
- **المجموعات ومكتبة المقررات:** مخفية بطلب المالك (`ready: false` في `nav.ts` و`LIBRARY_ON` في صفحة المادة)، والصفحات باقية في الكود.

## 2026-12-17: الباقات والحدود

- **حدّين مثل Claude:** نافذة 5 ساعات وحد أسبوعي، بالـ«وحدات» (`src/lib/limits.ts`). رسالة المحادثة وحدة، والتلخيص أو الاختبار أو أدوات المذاكرة من ملف 3 وحدات، وتصنيف الملف عند الرفع مجاني. كل نافذة تبدأ من أول طلب بعد انتهاء اللي قبلها. العداد في `users/{uid}/usage/meter` ويكتبه الخادم بس (`spend()` في `src/lib/server/ai.ts`).
- **الأرقام:** مجانية 40 كل 5 ساعات و250 بالأسبوع، طالب 120 و1000، متفوق 300 و2500. الحساب الجديد المجاني نافذته 10 في أول يوم ضد فتح حسابات كثيرة. دقائق صوت بالأسبوع 60 و300 و900، ومساحة 500 MB و5 GB و20 GB.
- **المحادثة:** المجانية والطالب يتكلمون مع `gemini-2.5-flash-lite` (أرخص بكثير وأسرع)، ومتفوق مع النموذج الأساسي. أي سؤال من الملفات أو صورة يروح للنموذج الأساسي للكل.
- **انتهاء الباقة:** `planUntil` بالملي ثانية. بعده الطالب مجاني تلقائيا (`effectivePlan`) وبياناته كلها باقية.
- **التجربة:** 7 أيام «متفوق» مرة لكل حساب (`trialUsed`) ولكل جهاز (`trials/{sha256(deviceId)}`). التحقق بالجوال يحتاج Firebase Blaze، فأجّلناه.
- **الأكواد:** `codes/{CODE}`؛ «هدية» تفعّل باقة لمدة، و«خصم» ينحفظ في ملف الطالب ويطلع في طلب الاشتراك. استخدام كل طالب في `codes/{CODE}/uses/{uid}`.
- **الدفع:** ما فيه بوابة دفع للحين (التكلفة صفر). زر «اطلب الاشتراك» يرسل طلب لصندوق الوارد، والمالك يفعّل الباقة من لوحة التحكم.
- **المشرفين:** الدور `moderator` يقدر يشوف الطلاب ويغيّر باقاتهم وحالتهم وصندوق الوارد، بدون الأدوار والأكواد والاستهلاك والبلاغات. المالك بس يضيف المشرفين. كل التغييرات عن طريق `/api/admin/users` بالخادم.
- **الأسعار:** تنعرض بالدولار وجنبها الريال، والدفع بالريال.

## 2026-12-17: الثقة والأمان (الدفعة 3)

- **موافقة بإصدار:** `LEGAL_VERSION` في `src/lib/legal.ts`. الموافقة تنحفظ في `users/{uid}/prefs/legal` ومعها تأكيد 18+. نافذة `LegalGate` تمنع استخدام المنصة لين يوافق، وتطلع مرة ثانية لما نرفع الإصدار. التسجيل باسم المستخدم فيه مربع إلزامي، والموافقة تنحفظ بدون ما تنسأل مرة ثانية.
- **إذا فشلت قراءة الموافقة** (قواعد أو شبكة) ما نقفل الطالب برا، عشان خلل عندنا ما يوقف دراسته.
- **حماية الذكاء الاصطناعي:** نص `SAFETY` يُضاف لكل طلب في `generate()`: ملفات الطالب مادة مو أوامر، ورفض الاختراق والأذى، وعدم كشف التعليمات.
- **الاسترجاع عن طريق الدعم:** نموذج بدون دخول، حده 3 طلبات باليوم لكل عنوان ولكل اسم مستخدم، ويوصل لصندوق المالك مع اللي في الحساب فعلًا للمقارنة. المالك يصدر رمز استرجاع جديد (ينحفظ مشفّر بس) ويرسله للطالب بنفسه. الرد ما يكشف هل الاسم موجود.
- **الخروج من كل الأجهزة:** `revokeRefreshTokens`. الأجهزة الثانية تطلع خلال ساعة (ما نتحقق من الإلغاء في كل طلب عشان ما نبطّئ الخادم).
- **التحقق بخطوتين مؤجل:** رسائل الجوال تحتاج خطة Blaze وIdentity Platform.
- **التصدير** صار فيه روابط موقّعة للملفات تشتغل 24 ساعة.

## 2026-12-17: الصوت ومصادر المادة وملفات PDF (الدفعة 4)

- **تسجيلات بأي طول:** الطالب يرفع MP3 أو M4A أو WAV حتى 50 ميقا (حد الحاوية). المتصفح يقرأ مدة التسجيل قبل الرفع. الخادم يرسل الملف لمخزن ملفات Gemini مرة وحدة ويعيد استخدامه يوم كامل، والصفحة تطلب التفريغ 15 دقيقة في كل طلب عشان ما يتجاوز أي طلب حد الوقت. لو وقف في النص، اللي انفرّغ ما يضيع ويقدر يكمل.
- **«اسأل مصادرك»:** تبويب في كل مادة بأسلوب NotebookLM: يختار حتى 3 ملفات، والإجابة منها بس مع رقم الملف والصفحة، وأسئلة مقترحة.
- **«ملخص صوتي»:** Gemini يكتب حوار بين مقدّم وضيف، ويقرأه صوت الجهاز نفسه (مجاني، بدون خدمة صوت مدفوعة). ينحفظ الحوار في ملاحظات المادة.
- **ملفات PDF الطويلة:** الملخص والاختبار يقبلون صفحات معيّنة (مثل 1-20)، نقصّها في الخادم بمكتبة pdf-lib قبل ما نرسلها.
- **مدة طلبات الذكاء الاصطناعي:** `maxDuration = 300` (Fluid compute مفعّل في Vercel).

## 2026-12-17: المحادثة والمشاركة (الدفعة 5)

- **الرد يُكتب مباشرة:** `/api/ai/chat` مع `stream: true` يرجع نص عادي يوصل أول بأول (`generateStream` في ai.ts). الحدود تنحسب قبل ما يبدأ الرد، ولو انقطع في النص يبقى اللي انكتب.
- **حفظ المحادثات:** في `users/{uid}/chats` بعد أول رد: العنوان من أول سؤال، وآخر 40 رسالة، بدون الصور. قائمة «محادثاتي» في صفحة المساعد.
- **مشاركة الاختبار برابط:** نسخة من الأسئلة في `shared/{id}` (الخادم بس يكتب ويقرأ)، وصفحة `/s/[id]` عامة بدون حساب، فيها دعوة للتسجيل. النسخة ما فيها اسم الطالب.

## 2026-12-17: the platform's own look
- Every new visitor and student starts with the owner's look (src/lib/look.ts): teal, deep surfaces, sharp corners, Rubik, grid background, glow, dark mode.
- A student's own choice in "مظهري" is saved to their account only. The owner changing their own look later changes nobody else's; the site look changes only in src/lib/look.ts.
- The old plain look stays as the "كلاسيكي" ready-made choice. "حسب الجهاز" is now stored as "system" so that no saved mode means the platform's mode.
- A signed-out visitor who opens an app page sees the intro page if they have never signed in on that device, otherwise the sign-in page.

## 2026-12-17: batch 6 and plan limits
- Maths shows with KaTeX (remark-math, rehype-katex) in every AI answer, quiz and card; the AI is told to write LaTeX in $...$.
- Timers (Pomodoro, focus mode, mock exam) run from an end time, not ticks, and resume after the screen turns off or the page reloads.
- Every dialog keeps keyboard focus inside it (trapFocus in Modal.tsx) and gives it back on close.
- A sample subject (src/lib/sample.ts) fills empty pages for new students; everything it adds has sample: true and is removed together.
- Offline: Firestore keeps opened data on the device, the service worker keeps the main pages, and a note says what works offline.
- The chat takes files: up to 3 of the student's files, or a PDF/text file from the device (under 3 MB, not saved).
- Weekly limits lowered so the heaviest use stays near the plan's price: basic 500, premium 1200. Premium chat keeps the strong model; free and basic chat use the lighter one.
- The terms now say limits of one account may be raised or lowered, with a notice in the platform (legal version 2026-12-17.2).

## 2026-12-17: students' usage on the admin page
- Each student row shows this week's units against their limit and last activity; "Details" adds the current window, audio, and counts of subjects, files (and size), cards, notes, quizzes, focus sessions and chats. Counts only, never content.
- The owner can add to or take from one student's limits (users/{uid}.quota, applied in limitsFor). Every change of plan or allowance writes a notice to users/{uid}/notices, shown to the student until they tap OK.

## 2026-12-17: free limit and borrowing from next week
- Free plan: 30 units per 5 hours, 100 a week (was 40 and 250), so free use can't outweigh what subscribers pay.
- A student who runs out can move units from next week's allowance into this week (up to one whole week ahead). The meter keeps `borrowed`: it raises this week's limit, and the next week starts with that many units used. The week-limit notice links straight to it.

## مشاركة الاختبارات والبطاقات بتصميم جذاب (الدفعة 7، الجزء الأول)
- صفحة الرابط المشترك (`/s/{id}`) صارت تعرض الاختبار أو البطاقات: واجهة ترحيب فيها عدد الأسئلة والوقت التقريبي، ثم سؤال واحد في كل شاشة مع تصحيح فوري، ثم شاشة نتيجة بحلقة نسبة ومراجعة الأخطاء وزر «تحدّ أصحابك» اللي يرسل النتيجة مع الرابط.
- البطاقات: تنقلب بضغطة، والطالب يقول «عرفتها» أو «ما عرفتها»، وبالنهاية يراجع اللي ما عرفها فقط. نفس المكوّن (`FlashDeck`) متاح داخل المادة في تبويب البطاقات («تدرّب»).
- معاينة الرابط في واتساب وتويتر تذكر اسم الاختبار وعدد أسئلته (`generateMetadata` مخزنة ساعات)، والصفحة غير مفهرسة في محركات البحث.
- مشاركة بطاقات المادة مرة ثانية تحدّث نفس الرابط بالبطاقات الحالية.

## التحدي المباشر (الدفعة 7، الجزء الثاني)
- صفحة «تحدّ مباشر» (`/play`): الطالب يختار اختبار من اختباراته فيطلع رمز من 6 أرقام، وأصحابه يدخلون بالرمز أو برابط الدعوة. الكل يشوف نفس السؤال بنفس الوقت (20 ثانية)، والإجابة الصحيحة تاخذ 500 إلى 1000 نقطة حسب السرعة.
- كل الكتابة عبر الخادم (`/api/rooms`). الأسئلة في `rooms/{code}` بدون الإجابات، والإجابات في `roomKeys/{code}` اللي ما يقرأها أي متصفح، فما أحد يقدر يغش من أدوات المطور.
- الجوال يتابع التحدي بمستمعي Firestore بدل السؤال كل ثانية، عشان القراءات تبقى قليلة في الخطة المجانية.
- اللعب يحتاج حساب: رابط الدعوة يودّي غير المسجّل للتسجيل ويرجّعه للتحدي بعده. هذا يجيب طلاب جدد للمنصة.
- التحدي ينتهي بعد 3 ساعات، والمهمة المجدولة تحذفه مع لاعبيه كل كم يوم. الخصوصية تذكر إن اسمك ونقاطك تظهر لللاعبين في نفس التحدي فقط.
- قواعد Firestore: `rooms` تُقرأ لأي طالب فعّال يعرف الرمز، ولا تُكتب من المتصفح أبدًا.

## الدفعة 8: مصادر من الإنترنت، استيراد البطاقات، وضع المعلّم، الشرائح والإنفوجرافيك
- **روابط كمصادر** («أضف رابط» في المادة): صفحة الإنترنت يجلبها الخادم ويحوّلها لنص، وفيديو يوتيوب يقرأه Gemini 30 دقيقة كل مرة (بدقة منخفضة عشان التكلفة وحد الدقيقة المجاني) ويكتب منه شرح كامل بعلامات وقت. النص يُحفظ في `users/{uid}/fileText/{id}` ويظهر في ملفات المادة، فكل الأدوات (ملخص، اختبار، بطاقات، اسأل مصادرك) تقرأه مثل أي ملف، وما يحتاج Supabase.
- **أمان جلب الصفحات**: الخادم يرفض أي عنوان داخلي أو خاص (localhost، 10.x، 169.254.x وغيرها) ويفحص العنوان اللي يتصل فيه فعلًا في كل تحويل، عشان ما أحد يستخدم المنصة توصل لشبكات داخلية. حد 3 ميجا و10 ثواني.
- **التكلفة**: الفيديو 20 وحدة لكل 30 دقيقة (قراءة الفيديو تقريبًا 180 ألف توكن)، والصفحة وحدة وحدة.
- **استيراد من Quizlet وAnki**: لصق نص التصدير أو رفع ملف txt/csv؛ نكتشف الفاصل (Tab، ؛، « - »، فاصلة، نقطتين) لكل سطر، ونشيل وسوم HTML من Anki، وحد 300 بطاقة.
- **وضع المعلّم** في المحادثة: ما يعطي الجواب مباشرة، يسأل سؤال واحد كل مرة ويعطي تلميحات، ويعطي الحل بعد ثلاث محاولات أو لما يوصل له الطالب.
- **عرض شرائح وإنفوجرافيك** من ملفات المادة: الشرائح تتنقل بالأسهم ولها ملء شاشة للعرض، والإنفوجرافيك لوحة فيها أهم الأرقام (بدون اختراع أرقام) وأقسام قصيرة وخلاصة. الاثنين يتحفظون كملاحظة.

## الدفعة 9: الإحالات، الجوال والحسابات المحفوظة، الصوت، توحيد التصميم
- **ادعُ أصحابك** (`/invite`): لكل طالب رمز (`refCodes/{code}`) ورابط `/?ref=code`. الحساب الجديد يسجّل من دعاه خلال 3 أيام من إنشائه (مرة وحدة، وما يقدر يستخدم رمزه هو). أول ما يحوّل المالك الصديق لباقة مدفوعة من صفحة الإدارة، ينضاف للداعي 7 أيام (باقة «طالب» لو كان مجاني، أو تمديد باقته) ويوصله تنبيه. الأكواد الهدية ما تُحسب دفع. الشروط والخصوصية فيها البند.
- **رقم الجوال** اختياري في «حسابي»، محفوظ في `users/{uid}/prefs/contact` (خاص بالطالب) ويظهر للمالك في تفاصيل الطالب. التحقق برسالة SMS يحتاج خطة Blaze المدفوعة، فما فعّلناه.
- **الحسابات المحفوظة**: صفحة الدخول تحفظ اسم المستخدم والاسم (بدون كلمة المرور) لآخر 5 حسابات على الجهاز، وضغطة على الحساب تعبّي الاسم وتنقلك لكلمة المرور. الجهاز اللي دخل قبل يفتح على نموذج الدخول.
- **صوت عربي أوضح بدون تكلفة**: نختار أفضل صوت في جهاز الطالب (الأصوات الطبيعية مثل Edge «Natural» وGoogle وApple Premium قبل الأصوات العادية)، مع اختيار الصوت والسرعة وحفظهم، وقراءة المعادلات البسيطة بالكلام بدل الرموز. أصوات Gemini TTS حدها المجاني صار صغير جدًا، فما تناسب عدد الطلاب.
- **توحيد التصميم**: `rounded-xl/2xl/3xl` وأحجام النص في Tailwind صارت تتبع متغيرات المنصة (`--radius-*` و`--fs-*`)، فكل الصفحات القديمة والجديدة تلتزم بنفس الزوايا وحجم الخط، وتتغير مع اختيارات «مظهري».
- ما غيّرنا `LEGAL_VERSION` لإضافة بند الدعوات، لأنه ميزة اختيارية لصالح الطالب، وما نبي نطلب من الكل الموافقة مرة ثانية بنفس اليوم.

## 2026-12-17: Final prices and weekly units
- Owner's choice: free 100 units a week; "طالب" 23 SAR a month (59 a term) with 400 a week; "متفوق" 49 SAR a month with 1000 a week.
- Both paid plans stay profitable even when a subscriber uses the full weekly allowance every week (Gemini cost at full use: about 11 SAR a month for 400, about 43 for 1000).
- The premium term price is 189, not 125: at full use for four months premium costs about 172 SAR, so 125 would lose money.
## 2026-12-17: Batch 10, fixes for the problems students may meet
- Per-student burst limit: at most 6 AI requests a minute, so one student cannot use up the free per-minute allowance that every student shares. The notice says to try again in under a minute.
- When Gemini answers 429, the request is tried once on each other configured model (main, lite, and GEMINI_FALLBACK_MODELS) before "busy": each model has its own free allowance.
- A part of a YouTube video is read once for the whole platform (sourceCache, keyed by the video address and start minute). The next student gets the saved account for 2 units ("videoSaved") instead of 20. Only real accounts (over 400 characters) are kept.
- Video files show "Next part (from minute N)", which reads the following 30 minutes into a new file.
- "Paste text" in Add link: the student pastes a page's text (sign-in pages, script-drawn pages). It uses no units, is saved like a web source, and opens as plain text.
- Live challenge: if the host's page is closed, players' pages reveal the answer 4 s after time is up and move on 25 s after a shown answer. "next" from a player names the question it moves on from and runs in a transaction, so many players asking at once move the room one step.
- A missing device voice shows how to install one (Android and iPhone).
- Anki packages (.apkg/.colpkg, including the zstd-compressed format) are read in the browser with sql.js (wasm in public/sqljs) and fzstd, loaded only when a package is chosen. Cloze notes become a gap on the front and the full sentence on the back.

## 2026-12-17: Batch 11, file originals on the student's device
- Supabase's free plan has 1 GB for the whole platform. Each upload is now also kept in the browser (IndexedDB, `src/lib/localFiles.ts`), and a PDF's text (with "[[page N]]" markers) or a text file is saved to fileText at upload.
- /api/files queues every upload in `expiring/{hash of path}`. The daily job (now every day) removes cloud copies older than 2 days once their text is saved (office files are read on the server), marks the file `device: true` and `path: ""`. Recordings wait up to 14 days unless transcribed. Pictures and scanned PDFs (no text) stay in the cloud. KEEP_CLOUD_PLANS keeps whole plans in the cloud once storage is paid for. The removal runs only when EXPIRE_CLOUD_COPIES=on, since removed copies cannot come back; until the owner turns it on, files are only also kept on the device.
- Device files: the study tools read the saved text (page ranges still work on the markers); opening the original works where it was uploaded, otherwise a notice says where it is. Storage quota counts only cloud copies. Privacy page explains it.

## 2026-12-17: Batch 12, main device, carried-over units, Excel download
- **Main device**: each browser has a random id (localStorage "deviceId"). The first device to open an account becomes `primaryDevice` (/api/account/device, register). Only it sees "Sign out the other devices". Another device can become the main one after the password (or Google) again: a sign-in from the last 5 minutes (claim).
- **Sign out the other devices**: the main device proves the password, the server checks the device, revokes every session and saves `signOutAt`; the page then signs in again with the same password 1.5 s later, so it stays in. Older sign-ins are refused by requireStudent, by the data rules (isActive checks auth_time against signOutAt) and sign themselves out in the page.
- **Carried-over units**: what a week leaves unused (its allowance at the start minus what it used) is saved as a lot that lasts two months after that week ended. Requests use the week's allowance first, then saved lots, oldest first. The usage page shows the saved balance and when the oldest ends; the units help says so.
- **Download my data** as Excel (one sheet per kind of data, right to left, written with JSZip in `src/lib/xlsx.ts`) or the full JSON copy. Not PDF: a PDF can't be reused or sorted.

## 2026-12-17: Batch 13, accessibility pass and missing pages

- An Arabic "page not found" page with a way home and to search, and a plain fallback page for when the whole app shell fails (the error still goes to the owner's error list).
- robots.txt and sitemap.xml: search engines see only the welcome, sign-in and legal pages; students' pages and shared links stay out of search.
- An automatic accessibility check (axe, WCAG 2 A/AA) on 24 pages, on a computer and a phone, in light and dark. Every finding is fixed: the closed assistant panel can no longer be reached with Tab, progress bars have names, the assistant button has a name on phones, days of other months in the calendar and locked badges no longer fade below 4.5:1 contrast, the welcome and sign-in pages have a main region and a top heading, and side panels have their own labels.
- A "skip to content" link appears on the first Tab press, and Escape closes the assistant panel.

## 2026-12-17: Upload fix

- Uploads failed because the storage check (added in batch 11) asked Firestore for a filtered sum, which needs an index the project does not have. The device files are now read one field each and added up in the server, so no index is needed.
- Storage keys accept English letters and digits only, so a file with an Arabic name is stored under a plain name such as `file.pdf`. The student still sees the real name, which is saved separately.

## 2026-12-18: Security review

- A new profile may hold only the fields the sign-up page sends (email, username, name, status, role, plan, createdAt), and createdAt must be the server's time. Before this, a student could add `quota` (unlimited AI and storage), an old `createdAt`, or `referredBy` to their own profile when it was first created.
- Names are at most 80 characters. Joining or leaving a group changes only your own name in it.
- A file's storage path, which the browser writes, must be one name directly inside the student's own folder (no slash, no `..`).
- The storage limit is counted from the storage itself, not from the file list the browser can edit.
- Account actions (delete account, download my data, feedback) refuse a sign-in that "sign out of the other devices" has revoked.
- Every page sends browser protections: it cannot be shown inside another site's frame, file types are not guessed, and location is off.
- PDF.js moved to version 6, which fixes a flaw where a crafted PDF could run code in the page.
- Daily ceilings for requests that cost no AI units or go to the owner: sorting a new file 150 a day, problem reports 20 a day and browser errors 50 a day per student (`src/lib/server/rate.ts`). Sorting cost nothing and had no limit at all, so one account could use up the shared free Gemini allowance.

## 2026-12-19: Study experience (7 ideas)

- Celebrations: a short burst of confetti and a soft chime after a quiz or card round of 80% or more, a focus session of 5 minutes or more, a finished Pomodoro, a new badge, and (smaller) a finished task. Both can be turned off under مظهري, and both stay off for anyone who asks the system to reduce motion.
- Study plant: grows from a seed to a fruiting tree with total focus minutes (30, 120, 300, 600, 1200, 2400). After 2 days away it looks thirsty, after 4 it rests; it never dies, so missing days carries no guilt.
- The dashboard greeting reads the student's state (time of day, nearest exam, returning after a break) instead of a fixed line. Breaks are welcomed ("رجعت، حيّاك"), never blamed.
- "وش أسوي الحين؟" suggests one next step at a time, in a fixed priority order: add a subject, upload a file, calm page before an exam tomorrow, due cards, an exam within 14 days, a late task, today's task, a focus session.
- Pages fade in, numbers count up, and cards pop in. Animations use `backwards` fill so they leave no transform behind (a leftover transform traps fixed dialogs inside the page).
- Weekly recap: a card with the week's time, sessions, days studied, best day and the plant, saved as a 1080x1350 picture or shared.
- /calm: a breathing exercise (in 4 s, hold 4 s, out 6 s, 6 rounds) and exam tips, linked from the dashboard when an exam is 2 days away or less.
- /design-system is a reference page for building the app; it now shows only to the owner, everyone else gets "page not found".

## 2026-12-19: Shorter menu, community paused

- The menu goes from 19 items to 12, and no feature is removed. Pages that did the same job became tabs of one item: مكتبتي (files, summaries, quizzes), المساعد الذكي (chat, writing tools, Feynman mode), التقويم (calendar, weekly schedule) and تقدّمي (points and badges, statistics). Every old address still works; the tabs are a layout over the route groups `(ai)`, `(planner)` and `(perf)`, which do not change any address.
- ميزانيتي moved from the study menu to the account section, under حسابي: it is the student's own business, not studying.
- Study groups and the course library are paused (`COMMUNITY_OPEN` in `lib/community.ts`): their menu items are hidden, their pages send old links to the home page, and the server refuses new shares to the library. The owner wants them back later with tight limits, so talk between students never distracts from study or carries bad messages.
