/* ══════════════════════════════════════════════════════════════════════════
   Arabic / RTL support (idea #69)

   Non-invasive by design: instead of tagging every element with data-i18n,
   this walks text nodes at runtime and swaps them against an EN→AR map,
   caching the originals so switching back is lossless. Anything missing from
   the dictionary simply stays in English — no broken keys, no empty strings.

   Technical proper nouns (AWS, Odoo, Zoho, Git, Django, LinkedIn, …) are
   deliberately left in Latin script, which is standard practice in Gulf
   professional/technical writing.

   NOTE: the Arabic copy below is Modern Standard Arabic written for a
   professional audience. It should be reviewed by a native speaker before
   being treated as final.
   ══════════════════════════════════════════════════════════════════════════ */

const AR = {
  // ── Chrome / nav ──
  'Skip to content': 'تخطَّ إلى المحتوى',
  'Available · Dubai, UAE': 'متاح · دبي، الإمارات',
  'Night': 'ليلي',
  'Day': 'نهاري',
  'Solar': 'شمسي',
  'Command': 'الأوامر',
  'Scroll to explore': 'مرّر للاستكشاف',

  // ── Hero ──
  '// IT Administrator · Dubai, UAE': '// مسؤول تقنية المعلومات · دبي، الإمارات',
  'Administrator': 'مسؤول تقنية المعلومات',
  'System Administrator': 'مسؤول أنظمة',
  'Software Engineer': 'مهندس برمجيات',
  'Digital Marketing': 'التسويق الرقمي',
  'Get in Touch': 'تواصل معي',
  'Resume': 'السيرة الذاتية',
  'IT Administration': 'إدارة تقنية المعلومات',
  'Systems · Networks · Support': 'الأنظمة · الشبكات · الدعم',
  'Infrastructure & Security': 'البنية التحتية والأمن',
  'Firewalls · Backup · DR': 'جدران الحماية · النسخ الاحتياطي · التعافي',
  'Cloud & Hosting': 'السحابة والاستضافة',
  'Mobile & Web Dev': 'تطوير التطبيقات والويب',
  'Marketing & Analytics': 'التسويق والتحليلات',
  'Ads · AppsFlyer · SEO': 'الإعلانات · AppsFlyer · SEO',

  // ── Ticker / stats ──
  'DOWNTIME CUT': 'خفض التوقف',
  'STAFF TRAINED': 'الموظفون المدرَّبون',
  'APPS LAUNCHED': 'التطبيقات المُطلقة',
  '2 LIVE': '٢ قيد التشغيل',
  'ERP ADOPTION': 'اعتماد نظام تخطيط الموارد',
  'IT SUPPORT': 'الدعم التقني',
  'LOCATIONS': 'المواقع',
  'LOCATION': 'الموقع',
  'DUBAI, UAE': 'دبي، الإمارات',
  'STATUS': 'الحالة',
  '● OPEN TO WORK': '● متاح للعمل',

  // ── Game panel ──
  'REFLEX TEST': 'اختبار سرعة البديهة',
  'Reflex Test': 'اختبار سرعة البديهة',
  'Click the targets.': 'انقر على الأهداف.',
  'Score': 'النتيجة',
  'Time': 'الوقت',
  'Combo': 'التتابع',
  'Start': 'ابدأ',
  'Complete': 'انتهى',
  'Save': 'حفظ',
  'Again': 'مرة أخرى',
  'Exit': 'خروج',
  'Touch and drag the name': 'المس الاسم واسحب',
  'New High Score! Enter your name:': 'رقم قياسي جديد! أدخل اسمك:',

  // ── About ──
  'About Me': 'نبذة عني',
  'Results-driven,': 'مدفوع بالنتائج،',
  'always': 'ودائم',
  'evolving': 'التطوّر',
  'IT Administrator spanning system administration, infrastructure, network security and support — plus hands-on iOS and Android development, middleware integration and digital marketing. Sole IT admin for a multi-brand business in Dubai, where I built and launched two production customer apps.':
    'مسؤول تقنية معلومات يغطي إدارة الأنظمة والبنية التحتية وأمن الشبكات والدعم الفني — إضافةً إلى تطوير عملي لتطبيقات iOS وAndroid وتكامل الأنظمة الوسيطة والتسويق الرقمي. المسؤول الوحيد عن تقنية المعلومات في شركة متعددة العلامات التجارية بدبي، حيث بنيتُ وأطلقتُ تطبيقين للعملاء.',
  'Years Experience': 'سنوات الخبرة',
  'Brands Managed': 'العلامات التجارية المُدارة',
  'CRM Lead Conversion': 'تحويل العملاء المحتملين',
  'Engagement Increase': 'زيادة التفاعل',
  'Email': 'البريد الإلكتروني',
  'UAE Mobile': 'الهاتف (الإمارات)',

  // ── Experience ──
  'Work': 'الخبرة',
  'Experience': 'العملية',
  'CURRENT': 'الحالي',
  'PREVIOUS': 'السابق',
  'IT Administrator': 'مسؤول تقنية المعلومات',
  'May 2025 → Present': 'مايو ٢٠٢٥ ← حتى الآن',
  'Feb 2021 → Mar 2025': 'فبراير ٢٠٢١ ← مارس ٢٠٢٥',
  'Dubai, UAE': 'دبي، الإمارات',
  'May 2025 – Present': 'مايو ٢٠٢٥ – حتى الآن',
  'Feb 2021 – Mar 2025': 'فبراير ٢٠٢١ – مارس ٢٠٢٥',
  'Live Role': 'الدور الحالي',
  'Laundry & Dry-Cleaning · Multi-Brand': 'الغسيل والتنظيف الجاف · علامات متعددة',
  'Sole IT administrator for a multi-brand laundry and dry-cleaning business in Dubai — Laundrybox and Diva Laundry. I built and launched both customer apps single-handedly, run the systems, integrations and marketing tech behind them, and coordinate vendors and agencies — from IDS Logic to SEO — including the AI SEO agency selection I led for the CEO.':
    'المسؤول الوحيد عن تقنية المعلومات في شركة غسيل وتنظيف جاف متعددة العلامات في دبي — Laundrybox وDiva Laundry. بنيتُ وأطلقتُ تطبيقَي العملاء بمفردي، وأدير الأنظمة والتكاملات وتقنيات التسويق التي تقف خلفهما، وأنسّق مع المورّدين والوكالات — من IDS Logic إلى وكالات تحسين محركات البحث — بما في ذلك اختيار وكالة SEO المعتمدة على الذكاء الاصطناعي الذي قدتُه نيابةً عن الرئيس التنفيذي.',
  'Mobile App Development': 'تطوير تطبيقات الهاتف',
  'Built and launched the Laundrybox app (iOS and Android) from scratch — live since August 2026 — then the Diva Laundry app from the same codebase, live since October 2026, with Stripe payments and tracking':
    'بنيتُ وأطلقتُ تطبيق Laundrybox (iOS وAndroid) من الصفر — متاح منذ أغسطس ٢٠٢٦ — ثم تطبيق Diva Laundry من الشيفرة نفسها، المتاح منذ أكتوبر ٢٠٢٦، مع مدفوعات Stripe وتتبّع الطلبات',
  'App Analytics & Release': 'تحليلات التطبيقات والإصدار',
  'AppsFlyer attribution, Microsoft Clarity funnels, BrowserStack testing and codebase fixes before each release, and app-install campaigns with deep links':
    'إسناد AppsFlyer ومسارات Microsoft Clarity واختبارات BrowserStack وإصلاح الشيفرة قبل كل إصدار، وحملات تثبيت التطبيق بروابط عميقة',
  'Middleware & Integrations': 'الأنظمة الوسيطة والتكاملات',
  'Azure middleware connecting CleanCloud POS to the apps and the WhatsApp ordering bots built in DoubleTick, plus POS escalations and B2B price lists':
    'نظام وسيط على Azure يربط CleanCloud POS بالتطبيقات وبروبوتات الطلب عبر واتساب المبنية على DoubleTick، إضافةً إلى معالجة تصعيدات نقاط البيع وقوائم أسعار عقود الشركات',
  'Systems & Infrastructure': 'الأنظمة والبنية التحتية',
  'Google Workspace and user security, Hikvision PoE CCTV with a 16-channel NVR, and a Yeastar PBX integrated with Zoho CRM':
    'Google Workspace وأمن المستخدمين، وكاميرات المراقبة Hikvision PoE مع مسجّل NVR بست عشرة قناة، ومقسم Yeastar المتكامل مع Zoho CRM',
  'Hosting, Web & Marketing Ops': 'الاستضافة والويب وعمليات التسويق',
  'Hostinger migration and domain transfers, the laundrybox.com and divalaundry.com WordPress sites, PPC landing pages, and Meta, Google and TikTok ad accounts':
    'ترحيل الاستضافة إلى Hostinger ونقل النطاقات، وموقعا laundrybox.com وdivalaundry.com على WordPress، وصفحات هبوط الإعلانات، وحسابات إعلانات Meta وGoogle وTikTok',
  'Reporting & AI Video': 'التقارير والفيديو بالذكاء الاصطناعي',
  'Automated reporting from AppsFlyer to Google Sheets, Porter Metrics and Looker Studio, DoubleTick leads via webhooks; Higgsfield promo videos and CTWA reel ads':
    'تقارير مؤتمتة من AppsFlyer إلى Google Sheets وPorter Metrics وLooker Studio، وتتبّع العملاء المحتملين من DoubleTick عبر webhooks، وفيديوهات ترويجية وإعلانات CTWA بأدوات Higgsfield',
  'Kerala & Bangalore, India': 'كيرالا وبنغالور، الهند',
  'Food & Beverage · Multi-Location': 'الأغذية والمشروبات · مواقع متعددة',
  'IT operations for three food-service brands across 10+ locations in Kerala and Bangalore — servers, networks and security, ERP and CRM integration, POS and CCTV, and digital marketing. I led IT, sales and marketing operations with the department heads, mentored the team and ran regular cross-department meetings.':
    'عمليات تقنية المعلومات لثلاث علامات تجارية في قطاع الأغذية عبر أكثر من ١٠ مواقع في كيرالا وبنغالور — الخوادم والشبكات والأمن، وتكامل أنظمة تخطيط الموارد وإدارة العملاء، ونقاط البيع وكاميرات المراقبة، والتسويق الرقمي. قدتُ عمليات تقنية المعلومات والمبيعات والتسويق مع رؤساء الأقسام، ووجّهتُ أعضاء الفريق، وعقدتُ اجتماعات دورية بين الأقسام.',
  'Multi-Site Infrastructure': 'بنية تحتية متعددة المواقع',
  'Managed servers, networks, hardware and user accounts across branches in Kerala and Bangalore; led system upgrades for 10+ locations, cutting downtime 25%':
    'أدرتُ الخوادم والشبكات والأجهزة وحسابات المستخدمين عبر الفروع في كيرالا وبنغالور، وقدتُ ترقيات الأنظمة في أكثر من ١٠ مواقع فانخفض التوقف بنسبة ٢٥٪',
  'ERP Integration': 'تكامل أنظمة تخطيط الموارد',
  "Managed a new ERP system's integration with finance and operations — data migration, 50+ employees trained, adoption up 30%":
    'أدرتُ تكامل نظام جديد لتخطيط الموارد مع فريقَي المالية والعمليات — ترحيل البيانات وتدريب أكثر من ٥٠ موظفًا وارتفاع الاعتماد بنسبة ٣٠٪',
  'Security & Backup': 'الأمن والنسخ الاحتياطي',
  'Implemented and monitored firewalls, antivirus software and encryption; managed data backup and disaster recovery plans':
    'طبّقتُ جدران الحماية وبرامج مكافحة الفيروسات والتشفير وراقبتُها، وأدرتُ خطط النسخ الاحتياطي والتعافي من الكوارث',
  'Key role in campaigns that raised online engagement 35%; a new CRM lifted lead conversion 20%':
    'دور رئيسي في حملات رفعت التفاعل الرقمي بنسبة ٣٥٪، ونظام جديد لإدارة العملاء رفع تحويل العملاء المحتملين بنسبة ٢٠٪',
  'Support, POS & CCTV': 'الدعم ونقاط البيع وكاميرات المراقبة',
  '1st and 2nd level support for hardware, software and network issues; POS systems and business apps; CCTV for security compliance':
    'دعم فني بالمستويين الأول والثاني لأعطال الأجهزة والبرمجيات والشبكات، وأنظمة نقاط البيع وتطبيقات الأعمال، وكاميرات المراقبة للامتثال الأمني',
  'Training, Records & Vendors': 'التدريب والتوثيق والمورّدون',
  'Trained employees on new systems; kept IT process and configuration records; coordinated equipment, software and connectivity vendors within budget':
    'درّبتُ الموظفين على الأنظمة الجديدة، ووثّقتُ عمليات تقنية المعلومات وإعداداتها بالتفصيل، ونسّقتُ مع مورّدي الأجهزة والبرمجيات والاتصال ضمن الميزانية',
  'Servers': 'الخوادم',
  'Vendor Mgmt': 'إدارة المورّدين',
  'CRM': 'إدارة العملاء',
  'POS': 'نقاط البيع',

  // ── Dashboard ──
  'IT Admin': 'لوحة تحكم',
  'Dashboard': 'تقنية المعلومات',
  'Server Status (demo)': 'حالة الخوادم (عرض توضيحي)',
  'Network Topology': 'طوبولوجيا الشبكة',
  'Downtime Reduced': 'خفض زمن التوقف',
  'Across 10+ locations': 'عبر أكثر من ١٠ مواقع',
  'Employees Trained': 'الموظفون المدرَّبون',
  'On ERP systems': 'على أنظمة تخطيط الموارد',
  '↓ via system upgrades': '↓ عبر ترقيات الأنظمة',
  '↑ 30% adoption rate': '↑ ٣٠٪ معدل الاعتماد',
  'CRM · call tracking': 'إدارة العملاء · تتبّع المكالمات',
  'POS · middleware': 'نقاط البيع · نظام وسيط',
  'Accounts': 'المحاسبة',
  'Measured Impact': 'الأثر المُقاس',
  'Downtime ↓': 'التوقف ↓',
  'ERP Adoption ↑': 'اعتماد تخطيط الموارد ↑',
  'Efficiency ↑': 'الكفاءة ↑',
  'ERP': 'تخطيط الموارد',
  'Security': 'الأمن',
  'Activity Log (demo)': 'سجل النشاط (عرض توضيحي)',

  // ── Skills ──
  'Technical': 'المهارات',
  'Skills': 'التقنية',
  'Core Technologies': 'التقنيات الأساسية',
  'System Administration': 'إدارة الأنظمة',
  'IT Operations': 'عمليات تقنية المعلومات',
  'Network Administration': 'إدارة الشبكات',
  'IT Documentation': 'توثيق تقنية المعلومات',
  'User Accounts': 'حسابات المستخدمين',
  'L1/L2 Support': 'الدعم بالمستويين ١ و٢',
  'Troubleshooting': 'تشخيص الأعطال',
  'Data Migration': 'ترحيل البيانات',
  'Servers & LAN': 'الخوادم والشبكات المحلية',
  'Antivirus': 'مكافحة الفيروسات',
  'Backup & DR': 'النسخ الاحتياطي والتعافي',
  'Network Security': 'أمن الشبكات',
  'Business Continuity': 'استمرارية الأعمال',
  'POS Systems': 'أنظمة نقاط البيع',
  'Hosting Migration': 'ترحيل الاستضافة',
  'Domain Management': 'إدارة النطاقات',
  'Software Development': 'تطوير البرمجيات',
  'ERP, POS & CRM': 'تخطيط الموارد ونقاط البيع وإدارة العملاء',
  'Digital Marketing & Analytics': 'التسويق الرقمي والتحليلات',
  'AI & Creative Tools': 'أدوات الذكاء الاصطناعي والإبداع',
  'Prompt Engineering': 'هندسة الأوامر',
  'AI Video': 'فيديو بالذكاء الاصطناعي',
  'Productivity': 'الإنتاجية',
  'Firewalls': 'جدران الحماية',
  'Software & Platforms': 'البرمجيات والمنصات',
  'Professional Skills': 'المهارات المهنية',
  'Problem Solving': 'حل المشكلات',
  'Team Leadership': 'قيادة الفرق',
  'Vendor Management': 'إدارة المورّدين',
  'Process Improvement': 'تحسين العمليات',
  'Time Management': 'إدارة الوقت',
  'Communication': 'التواصل',
  'Data Analysis': 'تحليل البيانات',
  'Technical Support': 'الدعم التقني',
  'User Training': 'تدريب المستخدمين',
  'Languages': 'اللغات',
  'English': 'الإنجليزية',
  '(Fluent)': '(بطلاقة)',
  'Tamil': 'التاميلية',
  '(Native)': '(لغة أم)',
  'Malayalam': 'المالايالامية',
  'Arabic': 'العربية',
  '(Basic)': '(أساسية)',
  'Certifications': 'الشهادات',
  'Junior Python Developer': 'مطوّر Python مبتدئ',
  'Digital Media & Office Tools': 'الوسائط الرقمية والأدوات المكتبية',

  // ── Projects ──
  'Key': 'أبرز',
  'Projects': 'المشاريع',
  'Outcome': 'النتيجة',
  'Ordering on WhatsApp': 'الطلب عبر واتساب',
  'Automation': 'الأتمتة',
  'WhatsApp Ordering Chatbots': 'روبوتات الطلب عبر واتساب',
  'Managed the WhatsApp chatbot flows for customer ordering at Laundrybox in DoubleTick Bot Studio, plus the Azure middleware that connects the ordering bots and both apps to CleanCloud POS. DoubleTick leads flow via webhooks into Google Sheets for daily reporting.':
    'أدرتُ مسارات روبوتات واتساب لطلبات العملاء في Laundrybox عبر DoubleTick Bot Studio، إضافةً إلى النظام الوسيط على Azure الذي يربط روبوتات الطلب والتطبيقين بـ CleanCloud POS. وتنتقل بيانات العملاء المحتملين من DoubleTick عبر webhooks إلى Google Sheets لإعداد التقارير اليومية.',
  '2 apps live · iOS + Android': 'تطبيقان يعملان · iOS و Android',
  'Mobile Apps': 'تطبيقات الهاتف',
  'Laundrybox & Diva Laundry Apps': 'تطبيقا Laundrybox و Diva Laundry',
  'Built and launched the Laundrybox customer app for iOS and Android from scratch, live since August 2026, then the Diva Laundry app from the same codebase, live since October 2026. Both take Stripe payments and track orders, connect to CleanCloud POS through the Azure middleware, and are tested on BrowserStack before every release.':
    'بنيتُ تطبيق Laundrybox للعملاء على iOS و Android من الصفر وأطلقته، ويعمل منذ أغسطس ٢٠٢٦، ثم تطبيق Diva Laundry من الشيفرة نفسها، ويعمل منذ أكتوبر ٢٠٢٦. يقبل التطبيقان الدفع عبر Stripe ويتتبعان الطلبات، ويرتبطان بـ CleanCloud POS عبر النظام الوسيط على Azure، ويُختبران على BrowserStack قبل كل إصدار.',
  'Process Design': 'تصميم العمليات',
  'Tracking': 'التتبّع',
  '25% less downtime': 'توقف أقل بنسبة ٢٥٪',
  'Infrastructure': 'البنية التحتية',
  'Multi-Site Infrastructure Upgrade': 'ترقية البنية التحتية متعددة المواقع',
  'Led system upgrades for 10+ locations across Kerala and Bangalore, reducing downtime by 25% — upgrading the IT infrastructure to integrated services to improve scalability and reduce costs, and optimising network speed and reliability.':
    'قدتُ ترقيات الأنظمة في أكثر من ١٠ مواقع في كيرالا وبنغالور، مما خفّض التوقف بنسبة ٢٥٪ — بترقية البنية التحتية التقنية إلى خدمات متكاملة لتحسين القابلية للتوسع وخفض التكاليف، وتحسين سرعة الشبكة وموثوقيتها.',
  'Networking': 'الشبكات',
  'System Upgrades': 'ترقيات الأنظمة',
  'Data & systems protected': 'حماية البيانات والأنظمة',
  'Network Security & Backup': 'أمن الشبكات والنسخ الاحتياطي',
  'Implemented and monitored security protocols across multi-branch operations — firewalls, antivirus software and encryption — to protect data and systems from cyber threats, and managed data backup and disaster recovery plans for business continuity.':
    'طبّقتُ بروتوكولات الأمان وراقبتُها عبر عمليات متعددة الفروع — جدران الحماية وبرامج مكافحة الفيروسات والتشفير — لحماية البيانات والأنظمة من التهديدات السيبرانية، وأدرتُ خطط النسخ الاحتياطي والتعافي من الكوارث لضمان استمرارية الأعمال.',
  'Firewall': 'جدار الحماية',
  'Encryption': 'التشفير',
  '50+ trained · +30% adoption': 'أكثر من ٥٠ متدرّبًا · +٣٠٪ اعتماد',
  'Managed the integration of a new ERP system with the finance and operations teams, including data migration, then trained 50+ employees on ERP systems — improving adoption rates by 30% — and kept detailed IT process and configuration records.':
    'أدرتُ تكامل نظام جديد لتخطيط الموارد مع فريقَي المالية والعمليات، بما في ذلك ترحيل البيانات، ثم درّبتُ أكثر من ٥٠ موظفًا على أنظمة تخطيط الموارد — فارتفعت معدلات الاعتماد بنسبة ٣٠٪ — مع توثيق تفصيلي لعمليات تقنية المعلومات وإعداداتها.',
  'Training': 'التدريب',
  '+20% conv · +35% engagement': '+٢٠٪ تحويل · +٣٥٪ تفاعل',
  'Marketing & CRM': 'التسويق وإدارة العملاء',
  'CRM & Digital Marketing': 'إدارة العملاء والتسويق الرقمي',
  'Implemented a new CRM system that improved lead tracking and conversion rates by 20%, and played a key role in digital marketing campaigns that increased online engagement by 35%.':
    'طبّقتُ نظامًا جديدًا لإدارة العملاء حسّن تتبّع العملاء المحتملين ورفع معدلات التحويل بنسبة ٢٠٪، وأدّيتُ دورًا رئيسيًا في حملات تسويق رقمي رفعت التفاعل الرقمي بنسبة ٣٥٪.',
  'Lead Tracking': 'تتبّع العملاء المحتملين',
  'Campaigns': 'الحملات',

  // ── Achievements ──
  'Results': 'النتائج',
  'Real': 'نتائج',
  'results,': 'حقيقية،',
  'measured.': 'ومقاسة.',
  'Every number below is a real, documented business outcome — delivered through technical precision, cross-team leadership, and a relentless focus on measurable impact.':
    'كل رقم أدناه نتيجة أعمال حقيقية وموثّقة — تحققت بدقة تقنية وقيادة عابرة للفرق وتركيز دائم على الأثر القابل للقياس.',
  'Discuss a Project →': 'لنناقش مشروعًا ←',
  'CRM Lead Conversion Uplift': 'ارتفاع تحويل العملاء المحتملين',
  'Implemented a new CRM system that improved lead tracking and raised conversion rates by 20%.':
    'طبّقتُ نظامًا جديدًا لإدارة العملاء حسّن تتبّع العملاء المحتملين ورفع معدلات التحويل بنسبة ٢٠٪.',
  'Online Engagement Increase': 'زيادة التفاعل الرقمي',
  'Played a key role in digital marketing campaigns that increased online engagement by 35% across the three brands.':
    'أدّيتُ دورًا رئيسيًا في حملات تسويق رقمي رفعت التفاعل الرقمي بنسبة ٣٥٪ عبر العلامات التجارية الثلاث.',
  'IT Process Efficiency Gain': 'تحسين كفاءة عمليات تقنية المعلومات',
  'Streamlined IT and implemented process improvements, yielding a 15% increase in overall efficiency.':
    'بسّطتُ عمليات تقنية المعلومات وطبّقتُ تحسينات على العمليات، محققًا زيادة بنسبة ١٥٪ في الكفاءة الإجمالية.',
  'Led system upgrades for 10+ locations, reducing downtime by 25% while optimising network speed and reliability.':
    'قدتُ ترقيات الأنظمة في أكثر من ١٠ مواقع، فانخفض التوقف بنسبة ٢٥٪ مع تحسين سرعة الشبكة وموثوقيتها.',

  // ── Contact ──
  'Open to Opportunities': 'متاح للفرص',
  "Let's": 'هيا',
  'connect': 'نتواصل',
  'Based in Dubai, UAE · Available for full-time roles & projects':
    'مقيم في دبي، الإمارات · متاح لوظائف بدوام كامل ومشاريع',

  // ── Palette footer hints ──
  'navigate': 'تنقّل',
  'select': 'اختيار',
  'close': 'إغلاق',
  'toggle': 'تبديل',

  // ── First-visit coach tip ──
  'Tip': 'نصيحة',
  'Got it': 'فهمت',
  'Take the tour': 'ابدأ الجولة',
  'Scroll, use ←/→ arrows, or press': 'مرّر، أو استخدم الأسهم ←/→، أو اضغط',
  'to jump anywhere.': 'للانتقال إلى أي قسم.',
  'Use the bar at the bottom to jump between sections.': 'استخدم الشريط في الأسفل للتنقل بين الأقسام.',

  // ── Misc chrome ──
  'Welcome back 👋': 'أهلًا بعودتك 👋',
  'Email copied': 'تم نسخ البريد الإلكتروني',
  'Phone copied': 'تم نسخ رقم الهاتف'
};

const PLACEHOLDERS = {
  'Ask about Yasief…': 'اسأل عن ياسيف…',
  'Navigate or search…': 'تنقّل أو ابحث…'
};

let arabicOn = false;
const originals = new Map();      // textNode -> original string
const originalPH = new Map();     // input   -> original placeholder
const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'CANVAS', 'CODE', 'svg']);

function textNodes() {
  const out = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode(n) {
      if (!n.nodeValue || !n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
      let p = n.parentNode;
      while (p && p !== document.body) {
        if (SKIP.has(p.nodeName) || SKIP.has(p.nodeName.toLowerCase())) return NodeFilter.FILTER_REJECT;
        if (p.classList && (p.classList.contains('term-body') || p.classList.contains('no-i18n'))) return NodeFilter.FILTER_REJECT;
        p = p.parentNode;
      }
      return NodeFilter.FILTER_ACCEPT;
    }
  });
  let n; while ((n = walker.nextNode())) out.push(n);
  return out;
}

function toArabic() {
  textNodes().forEach(n => {
    const raw = n.nodeValue;
    const key = raw.trim();
    // An element can carry its own Arabic text (data-ar) where the same English word
    // needs a different translation than the dictionary's, e.g. short labels in the section bar.
    const own = n.parentNode && n.parentNode.dataset ? n.parentNode.dataset.ar : '';
    const hit = own || AR[key];
    if (!hit) return;
    if (!originals.has(n)) originals.set(n, raw);
    n.nodeValue = raw.replace(key, hit);
  });
  document.querySelectorAll('input[placeholder]').forEach(el => {
    const hit = PLACEHOLDERS[el.placeholder];
    if (hit) { if (!originalPH.has(el)) originalPH.set(el, el.placeholder); el.placeholder = hit; }
  });
}

function toEnglish() {
  originals.forEach((val, node) => { if (node.isConnected) node.nodeValue = val; });
  originals.clear();
  originalPH.forEach((val, el) => { if (el.isConnected) el.placeholder = val; });
  originalPH.clear();
}

// Arabic webfont is fetched only when Arabic is first switched on, so
// English visitors never download it.
function ensureArabicFont() {
  if (document.getElementById('ar-font')) return;
  const l = document.createElement('link');
  l.id = 'ar-font'; l.rel = 'stylesheet';
  l.href = 'https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&display=swap';
  document.head.appendChild(l);
}

function apply(lang) {
  const html = document.documentElement;
  arabicOn = lang === 'ar';
  if (arabicOn) {
    ensureArabicFont();
    html.setAttribute('lang', 'ar');
    document.body.classList.add('ar');
    toArabic();
  } else {
    toEnglish();
    html.setAttribute('lang', 'en');
    document.body.classList.remove('ar');
  }
  // NOTE: dir is deliberately NOT set on <html>. This layout positions panels
  // with translateX inside a max-content flex track; flipping the document's
  // layout origin to RTL moves them off-screen. RTL is applied per-container
  // in CSS (body.ar .panel/#nav/.modal-box) so text flips while the slider
  // geometry stays identical.
  const btn = document.getElementById('lang-toggle');
  if (btn) {
    btn.setAttribute('aria-pressed', arabicOn ? 'true' : 'false');
    const lbl = btn.querySelector('.lang-lbl');
    if (lbl) lbl.textContent = arabicOn ? 'EN' : 'ع';
    btn.setAttribute('aria-label', arabicOn ? 'Switch to English' : 'التبديل إلى العربية');
  }
  try { localStorage.setItem('yasiefLang', arabicOn ? 'ar' : 'en'); } catch (e) {}
}

function init() {
  const btn = document.getElementById('lang-toggle');
  if (btn) btn.addEventListener('click', () => apply(arabicOn ? 'en' : 'ar'));
  let saved = 'en';
  try { saved = localStorage.getItem('yasiefLang') || 'en'; } catch (e) {}
  if (saved === 'ar') setTimeout(() => apply('ar'), 600); // let the boot animation settle first
  window.setLang = apply;
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
