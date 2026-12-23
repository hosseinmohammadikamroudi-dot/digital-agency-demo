import type { LucideIcon } from 'lucide-react'
import {
  Accessibility,
  Activity,
  BarChart3,
  BookOpenText,
  BriefcaseBusiness,
  Code2,
  Gauge,
  GraduationCap,
  Layers3,
  Megaphone,
  MonitorSmartphone,
  PenTool,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from 'lucide-react'
import type { Service } from '@agency/shared'
import type { ServiceId } from './pricing'

export type ServiceContentEntry = {
  slug: ServiceId
  number: string
  tag: string
  cardTag: string
  icon: LucideIcon
  summary: string
  intro: string
  outcomes: string[]
  process: string[]
  features: string[]
  related: ServiceId[]
}

/** Static editorial metadata for the fixed service catalog; labels, prices and active state come from the API. */
export const serviceContent: ServiceContentEntry[] = [
  {
    slug: 'web-design',
    number: '۰۱',
    tag: 'WEB DESIGN & DEVELOPMENT',
    cardTag: 'Website',
    icon: MonitorSmartphone,
    summary: 'وب‌سایتی اختصاصی، سریع و قابل توسعه که با هویت برند و مسیر واقعی مشتریان شما هماهنگ باشد.',
    intro:
      'وب‌سایت فقط یک ویترین آنلاین نیست؛ بخشی از تجربه مشتری و زیرساخت رشد کسب‌وکار شماست. پیش از نوشتن کد، هدف‌ها، مخاطبان و مسیرهای اصلی را مشخص می‌کنیم.',
    outcomes: [
      'طراحی متناسب با هویت بصری و نیاز کسب‌وکار',
      'نمایش درست در موبایل، تبلت و دسکتاپ',
      'ساختار فنی توسعه‌پذیر و قابل نگهداری',
      'سئوی فنی پایه و ساختار محتوایی منظم',
      'توجه به سرعت، امنیت و دسترس‌پذیری',
      'آموزش مدیریت و مستندات تحویل',
    ],
    process: [
      'شناخت کسب‌وکار و نیازمندی‌ها',
      'تعیین ساختار صفحات و مسیر کاربر',
      'طراحی رابط و دریافت بازخورد',
      'توسعه، آزمون و بهینه‌سازی',
      'تحویل، آموزش و برنامه پشتیبانی',
    ],
    features: [
      'طراحی اختصاصی',
      'پنل مدیریت محتوا',
      'فروشگاه و پرداخت آنلاین',
      'نقش‌های کاربری',
      'اتصال API',
      'قابلیت PWA در پروژه‌های سازگار',
    ],
    related: ['ui-ux', 'seo', 'support'],
  },
  {
    slug: 'ui-ux',
    number: '۰۲',
    tag: 'UI / UX DESIGN',
    cardTag: 'Experience',
    icon: PenTool,
    summary: 'تبدیل نیاز کاربران به تجربه‌ای روشن و رابطی زیبا، ساده و هدفمند برای محصول دیجیتال شما.',
    intro:
      'رابط خوب فقط زیبا نیست؛ باید به کاربر کمک کند بدون سردرگمی به هدفش برسد. طراحی را با شناخت مسئله و رفتار کاربر آغاز می‌کنیم، نه با انتخاب رنگ و چیدمان.',
    outcomes: [
      'شناخت کاربران، نیازها و سناریوهای استفاده',
      'نقشه مسیر کاربر و معماری اطلاعات',
      'وایرفریم و نمونه اولیه تعاملی',
      'طراحی رابط واکنش‌گرا',
      'سیستم طراحی و کامپوننت‌های قابل استفاده مجدد',
      'تحویل فایل‌ها و راهنمای پیاده‌سازی',
    ],
    process: [
      'جلسه کشف و بررسی رقبا',
      'تعریف ساختار و جریان‌ها',
      'وایرفریم و اعتبارسنجی اولیه',
      'طراحی UI و نمونه تعاملی',
      'بازبینی و تحویل فایل طراحی',
    ],
    features: ['تحقیق کاربر', 'User Flow', 'Wireframe', 'Prototype', 'Design System', 'بررسی دسترس‌پذیری'],
    related: ['web-design', 'marketing'],
  },
  {
    slug: 'seo',
    number: '۰۳',
    tag: 'SEARCH ENGINE OPTIMIZATION',
    cardTag: 'SEO',
    icon: Search,
    summary: 'بهبود زیرساخت فنی، ساختار صفحات و محتوای سایت برای جذب مخاطب مرتبط از جست‌وجو.',
    intro:
      'سئو یک اقدام یک‌باره یا وعده رتبه قطعی نیست. با بررسی وضعیت فعلی، فرصت‌ها و رقابت حوزه، برنامه‌ای قابل اندازه‌گیری برای بهبود تدریجی دیده‌شدن سایت طراحی می‌کنیم.',
    outcomes: [
      'ممیزی فنی و بررسی قابلیت خزش و ایندکس',
      'تحقیق کلمات کلیدی و نیت جست‌وجو',
      'بهینه‌سازی عنوان، توضیحات و ساختار صفحات',
      'بهبود لینک‌سازی داخلی و داده‌های ساختاریافته',
      'برنامه محتوایی و اولویت‌بندی صفحات',
      'گزارش عملکرد و پیشنهادهای بهبود',
    ],
    process: [
      'دریافت دسترسی‌ها و بررسی وضعیت',
      'تحقیق بازار، رقبا و کلمات کلیدی',
      'رفع موانع فنی و بهینه‌سازی داخلی',
      'اجرای برنامه محتوا و توسعه',
      'پایش، گزارش و اصلاح مستمر',
    ],
    features: ['SEO تکنیکال', 'SEO داخلی', 'استراتژی محتوا', 'Local SEO', 'تحلیل رقبا', 'گزارش‌گیری'],
    related: ['content', 'web-design', 'marketing'],
  },
  {
    slug: 'content',
    number: '۰۴',
    tag: 'CONTENT STRATEGY & PRODUCTION',
    cardTag: 'Content',
    icon: BookOpenText,
    summary: 'محتوایی مفید و منسجم که به پرسش مخاطب پاسخ دهد و در مسیر تصمیم‌گیری به او کمک کند.',
    intro:
      'محتوای مؤثر از شناخت مخاطب شروع می‌شود. موضوع، قالب، لحن و هدف هر محتوا را متناسب با مسیر مشتری و استراتژی کسب‌وکار تعیین می‌کنیم.',
    outcomes: [
      'تدوین استراتژی و تقویم محتوایی',
      'نگارش صفحات خدمات و معرفی کسب‌وکار',
      'تولید مقاله و محتوای آموزشی',
      'توضیحات محصول و دسته‌بندی فروشگاه',
      'بازنویسی و به‌روزرسانی محتوای موجود',
      'بارگذاری و قالب‌بندی محتوا در سایت',
    ],
    process: [
      'شناخت مخاطب و هدف محتوا',
      'تحقیق موضوع و کلیدواژه',
      'تعیین ساختار و لحن',
      'تولید و بازبینی محتوا',
      'انتشار و ارزیابی عملکرد',
    ],
    features: ['تقویم محتوا', 'مقاله تخصصی', 'صفحات خدمات', 'محتوای محصول', 'بازنویسی', 'بهینه‌سازی محتوا'],
    related: ['seo', 'marketing'],
  },
  {
    slug: 'marketing',
    number: '۰۵',
    tag: 'DIGITAL MARKETING',
    cardTag: 'Marketing',
    icon: Megaphone,
    summary: 'طراحی مسیرهای جذب، تبدیل و بازگشت مشتری با تمرکز بر هدف، کانال مناسب و سنجش‌پذیری.',
    intro:
      'بازاریابی دیجیتال زمانی اثربخش است که کانال‌ها در خدمت یک هدف مشخص باشند. برنامه را بر اساس مخاطب، پیشنهاد ارزش و منابع قابل تخصیص طراحی می‌کنیم.',
    outcomes: [
      'تدوین استراتژی و شاخص‌های عملکرد',
      'طراحی کمپین و صفحه فرود',
      'برنامه‌ریزی شبکه‌های اجتماعی',
      'بهینه‌سازی نرخ تبدیل و مسیر خرید',
      'تنظیم رویدادهای تحلیلی و UTM',
      'گزارش و پیشنهاد گام بعدی',
    ],
    process: [
      'تعریف هدف و مخاطب',
      'بررسی کانال‌ها و داده‌های موجود',
      'طراحی پیام و کمپین',
      'اجرا و پایش',
      'تحلیل نتایج و بهینه‌سازی',
    ],
    features: ['مدیریت کمپین', 'Landing Page', 'CRO', 'تحلیل داده', 'شبکه‌های اجتماعی', 'ایمیل مارکتینگ'],
    related: ['content', 'seo', 'ui-ux'],
  },
  {
    slug: 'support',
    number: '۰۶',
    tag: 'CARE & MAINTENANCE',
    cardTag: 'Support',
    icon: ShieldCheck,
    summary: 'مراقبت فنی و محتوایی پس از تحویل برای حفظ امنیت، پایداری و کیفیت تجربه سایت.',
    intro:
      'تحویل سایت پایان همکاری نیست. بسته به فناوری و نیاز پروژه، برنامه‌ای روشن برای نگهداری، به‌روزرسانی، پشتیبان‌گیری و رسیدگی به درخواست‌ها تعریف می‌کنیم.',
    outcomes: [
      'پایش سلامت و دسترس‌پذیری سایت',
      'به‌روزرسانی‌های برنامه‌ریزی‌شده',
      'پشتیبان‌گیری و بررسی امکان بازیابی',
      'رفع خطا و بررسی مشکلات فنی',
      'به‌روزرسانی محتوا طبق توافق',
      'گزارش فعالیت و درخواست‌های انجام‌شده',
    ],
    process: [
      'تحویل مستندات و بررسی زیرساخت',
      'تعیین سطح خدمت و محدوده پشتیبانی',
      'برنامه نگهداری و پشتیبان‌گیری',
      'رسیدگی و ثبت درخواست‌ها',
      'گزارش دوره‌ای و بازبینی نیازها',
    ],
    features: ['پشتیبانی فنی', 'Backup', 'به‌روزرسانی', 'پایش امنیت', 'مدیریت محتوا', 'گزارش دوره‌ای'],
    related: ['web-design', 'training'],
  },
  {
    slug: 'training',
    number: '۰۷',
    tag: 'TRAINING & KNOWLEDGE TRANSFER',
    cardTag: 'Training',
    icon: GraduationCap,
    summary: 'آموزش کاربردی و مستندات متناسب با نقش افراد برای مدیریت مطمئن‌تر محصول دیجیتال.',
    intro:
      'هدف آموزش این است که تیم شما بتواند کارهای روزمره را مستقل و درست انجام دهد. محتوای آموزشی بر اساس پنل، فرایندها و سطح آشنایی افراد تنظیم می‌شود.',
    outcomes: [
      'آموزش مدیریت صفحات و محتوای سایت',
      'راهنمای مدیریت محصولات و سفارش‌ها',
      'آموزش نقش‌ها و دسترسی‌ها',
      'جلسات پرسش و پاسخ',
      'راهنمای متنی یا ویدئویی',
      'تحویل چک‌لیست کارهای متداول',
    ],
    process: [
      'شناخت افراد و سطح نیاز',
      'تعیین سرفصل‌ها و سناریوها',
      'آماده‌سازی راهنما',
      'برگزاری آموزش عملی',
      'جمع‌بندی و تحویل مستندات',
    ],
    features: ['جلسه آنلاین', 'آموزش حضوری توافقی', 'راهنمای ویدئویی', 'مستندات', 'آموزش مدیران', 'آموزش تیم محتوا'],
    related: ['support', 'web-design'],
  },
]

export const serviceContentBySlug = new Map(serviceContent.map((service) => [service.slug, service]))

export const projects = [
  {
    slug: 'dorsa-commerce',
    name: 'دُرسا',
    category: 'فروشگاه اینترنتی',
    type: 'مفهومی',
    title: 'تجربه خرید ساده برای یک برند سبک زندگی',
    description: 'مفهوم یک فروشگاه با تمرکز بر کشف محصول، دسته‌بندی روشن و مسیر خرید کم‌اصطکاک.',
    services: ['طراحی فروشگاه', 'UI/UX', 'سئوی پایه'],
    result: 'تمرکز طراحی بر ساده‌سازی مسیر کشف تا خرید؛ بدون ادعای نتیجه تجاری واقعی.',
    tone: 'rose',
    icon: ShoppingBag,
    scope: [
      'صفحه اصلی و دسته‌بندی‌ها',
      'جست‌وجو و فیلتر محصولات',
      'صفحه جزئیات محصول',
      'سبد خرید و مراحل پرداخت به‌صورت مفهومی',
    ],
  },
  {
    slug: 'arnika-learning',
    name: 'آرنیکا',
    category: 'آموزش آنلاین',
    type: 'مفهومی',
    title: 'ساختار منظم برای محتوای آموزشی',
    description: 'نمونه‌ای مفهومی از پلتفرم آموزشی با مسیر یادگیری، معرفی دوره‌ها و فضای مدرس.',
    services: ['طراحی محصول', 'UI/UX', 'تولید محتوا'],
    result: 'نمایش ساختار یادگیری و دسترسی سریع به محتوای دوره‌ها.',
    tone: 'violet',
    icon: GraduationCap,
    scope: ['کاتالوگ دوره‌ها', 'صفحه معرفی دوره', 'پروفایل مدرس', 'داشبورد آموزشی نمایشی'],
  },
  {
    slug: 'vira-booking',
    name: 'ویرا',
    category: 'سامانه رزرو',
    type: 'مفهومی',
    title: 'رزرو خدمات با چند قدم روشن',
    description: 'طرح اولیه سامانه رزرو با تمرکز بر انتخاب خدمت، زمان و دریافت تأیید.',
    services: ['طراحی سامانه', 'طراحی تجربه', 'توسعه رابط'],
    result: 'کاهش ابهام در فرایند رزرو با نمایش مرحله و وضعیت انتخاب‌ها.',
    tone: 'cyan',
    icon: Activity,
    scope: ['انتخاب خدمت', 'تقویم و زمان‌بندی', 'اطلاعات رزرو', 'صفحه پیگیری'],
  },
  {
    slug: 'rava-corporate',
    name: 'راوا',
    category: 'وب‌سایت شرکتی',
    type: 'مفهومی',
    title: 'هویت حرفه‌ای برای معرفی یک مجموعه',
    description: 'مفهوم وب‌سایت شرکتی با ساختار خدمات، معرفی توانمندی‌ها و مسیر ارتباط.',
    services: ['طراحی وب‌سایت', 'تولید محتوا', 'سئوی پایه'],
    result: 'اولویت با روایت منسجم خدمات و دسترسی سریع به اطلاعات کلیدی است.',
    tone: 'blue',
    icon: BriefcaseBusiness,
    scope: ['صفحه اصلی', 'صفحات خدمات', 'درباره مجموعه', 'فرم درخواست مشاوره'],
  },
  {
    slug: 'nova-platform',
    name: 'NOVA',
    category: 'داشبورد نرم‌افزاری',
    type: 'مفهومی',
    title: 'اطلاعات پیچیده در یک نمای قابل فهم',
    description: 'کانسپت رابط کاربری برای داشبورد مدیریتی با کارت‌های آماری و نمودارهای ساده.',
    services: ['تحقیق UX', 'طراحی UI', 'Design System'],
    result: 'اولویت با خوانایی داده‌ها، سلسله‌مراتب بصری و دسترسی سریع است.',
    tone: 'dark',
    icon: BarChart3,
    scope: ['نمای کلی شاخص‌ها', 'فهرست فعالیت‌ها', 'فیلترهای داده', 'کامپوننت‌های طراحی'],
  },
  {
    slug: 'mehr-clinic',
    name: 'مِهر',
    category: 'وب‌سایت خدماتی',
    type: 'مفهومی',
    title: 'دسترسی ساده به اطلاعات و خدمات',
    description: 'مفهوم وب‌سایت خدماتی با اطلاعات قابل اعتماد، معرفی خدمات و راه ارتباط.',
    services: ['طراحی وب‌سایت', 'UI/UX', 'سئوی محلی'],
    result: 'اطلاعات کلیدی و راه‌های ارتباطی در اولویت تجربه قرار می‌گیرند.',
    tone: 'green',
    icon: Accessibility,
    scope: ['معرفی خدمات', 'معرفی متخصصان', 'سؤالات پرتکرار', 'درخواست نوبت مفهومی'],
  },
]

export const faqs = [
  {
    q: 'آیا طراحی سایت با قالب آماده انجام می‌شود؟',
    a: 'رویکرد پیشنهادی ما طراحی متناسب با هویت و نیاز پروژه است. در صورت استفاده از هر ابزار یا زیرساخت آماده، محدوده و اثر آن پیش از شروع شفاف اعلام می‌شود.',
  },
  {
    q: 'هزینه نهایی پروژه چگونه مشخص می‌شود؟',
    a: 'هزینه بر اساس نوع خدمت، حجم کار، پیچیدگی، امکانات و زمان‌بندی تعیین می‌شود. پس از نیازسنجی، پیشنهاد مکتوب شامل اقلام هزینه و محدوده اجرا ارائه خواهد شد.',
  },
  {
    q: 'آیا امکان پرداخت مرحله‌ای وجود دارد؟',
    a: 'امکان پرداخت مرحله‌ای می‌تواند بر اساس مبلغ، مدت و نقاط تحویل پروژه در پیشنهاد و قرارداد مشخص شود؛ شرایط برای همه پروژه‌ها یکسان نیست.',
  },
  {
    q: 'منظور از ویرایش نامحدود چیست؟',
    a: 'بازبینی و اصلاحات طراحی تا تأیید نهایی در محدوده نیازمندی‌ها و قرارداد تعریف می‌شود. تغییر دامنه، افزودن قابلیت یا بازطراحی مسیر توافق‌شده، درخواست جداگانه محسوب می‌شود.',
  },
  {
    q: 'آیا رتبه مشخصی در گوگل تضمین می‌شود؟',
    a: 'خیر. رتبه‌بندی به عوامل متعدد و رقابت بازار وابسته است. تعهد ما اجرای اصول فنی و محتوایی، شفافیت در اقدامات و گزارش‌پذیری است، نه تضمین رتبه.',
  },
  {
    q: 'مالکیت وب‌سایت و فایل‌ها با چه کسی است؟',
    a: 'مالکیت و نحوه تحویل کد، طراحی، محتوا، دسترسی‌ها و مجوز ابزارهای ثالث در قرارداد مشخص می‌شود. هدف، تحویل شفاف اقلام توافق‌شده به کارفرماست.',
  },
]

export const processStages = [
  { icon: Sparkles, title: 'شناخت و کشف', text: 'هدف، مخاطب، مسئله و محدودیت‌های پروژه را روشن می‌کنیم.' },
  { icon: Layers3, title: 'برنامه و طراحی', text: 'ساختار، تجربه کاربر، محدوده و برنامه زمانی را تدوین می‌کنیم.' },
  { icon: Code2, title: 'توسعه و ارزیابی', text: 'راهکار را می‌سازیم، آزمایش می‌کنیم و بازخورد می‌گیریم.' },
  { icon: Gauge, title: 'تحویل و رشد', text: 'آموزش، مستندات و مسیر پشتیبانی و بهبود را تحویل می‌دهیم.' },
]

export type MarketingService = ServiceContentEntry & {
  id: ServiceId
  title: string
  shortTitle: string
  summary: string
  seoTitle: string
  seoDescription: string
  seoKeywords: string[]
}

export const SERVICE_ICON_OPTIONS: { value: string; label: string }[] = [
  { value: 'briefcase', label: 'کیف کار (پیش‌فرض)' },
  { value: 'monitor', label: 'نمایشگر و وب‌سایت' },
  { value: 'pen', label: 'طراحی و رابط کاربری' },
  { value: 'search', label: 'جست‌وجو و سئو' },
  { value: 'book', label: 'محتوا و آموزش' },
  { value: 'megaphone', label: 'بازاریابی و کمپین' },
  { value: 'shield', label: 'پشتیبانی و امنیت' },
  { value: 'graduation', label: 'آموزش و انتقال دانش' },
  { value: 'code', label: 'توسعه نرم‌افزار' },
  { value: 'layers', label: 'سرویس‌های چندلایه' },
  { value: 'gauge', label: 'عملکرد و سرعت' },
  { value: 'shopping-bag', label: 'فروشگاه آنلاین' },
  { value: 'sparkles', label: 'خدمات خلاقانه' },
  { value: 'activity', label: 'پایش و تحلیل' },
  { value: 'bar-chart', label: 'داده و گزارش' },
]

const serviceIconMap = new Map<string, LucideIcon>([
  ['monitor', MonitorSmartphone],
  ['pen', PenTool],
  ['search', Search],
  ['book', BookOpenText],
  ['megaphone', Megaphone],
  ['shield', ShieldCheck],
  ['graduation', GraduationCap],
  ['code', Code2],
  ['layers', Layers3],
  ['gauge', Gauge],
  ['shopping-bag', ShoppingBag],
  ['briefcase', BriefcaseBusiness],
  ['sparkles', Sparkles],
  ['activity', Activity],
  ['bar-chart', BarChart3],
  ['web-design', MonitorSmartphone],
  ['ui-ux', PenTool],
  ['seo', Search],
  ['content', BookOpenText],
  ['marketing', Megaphone],
  ['support', ShieldCheck],
  ['training', GraduationCap],
])

export function resolveServiceIcon(icon: string | undefined, fallback?: LucideIcon): LucideIcon {
  if (icon) {
    const matched = serviceIconMap.get(icon.trim().toLowerCase())
    if (matched) return matched
  }
  return fallback ?? BriefcaseBusiness
}

function toPersianNumber(value: number): string {
  return value.toLocaleString('fa-IR', { minimumIntegerDigits: 2, useGrouping: false })
}

type MarketingServiceInput = Pick<Service, 'id' | 'label' | 'shortLabel' | 'category' | 'description'> &
  Partial<
    Pick<
      Service,
      'tagline' | 'longDescription' | 'features' | 'icon' | 'seoTitle' | 'seoDescription' | 'seoKeywords' | 'active'
    >
  >

const fallbackFeatures = [
  'مشاوره و نیازسنجی',
  'برنامه‌ریزی اجرا',
  'تحویل خروجی‌ها',
  'مستندسازی',
  'پشتیبانی پس از تحویل',
]

const fallbackProcess = [
  'شناخت نیاز و تعیین محدوده',
  'برنامه‌ریزی و طراحی راهکار',
  'اجرا و ارزیابی مرحله‌ای',
  'تحویل و مستندسازی',
  'پشتیبانی و بهبود',
]

export function toMarketingService(service: MarketingServiceInput, index?: number): MarketingService {
  const meta = serviceContentBySlug.get(service.id)
  const summary =
    service.description.trim() ||
    service.tagline?.trim() ||
    meta?.summary ||
    `${service.label} با رویکردی متناسب با نیاز و دامنه پروژه شما ارائه می‌شود.`
  const features =
    service.features && service.features.length > 0 ? service.features : (meta?.features ?? fallbackFeatures)
  const number = meta?.number ?? (typeof index === 'number' ? toPersianNumber(index + 1) : '')
  const tag = service.tagline?.trim() || meta?.tag || service.category || 'خدمت دیجیتال'
  const cardTag = meta?.cardTag || service.shortLabel || service.label
  const slug = service.id
  return {
    slug,
    number,
    tag,
    cardTag,
    icon: resolveServiceIcon(service.icon, meta?.icon),
    summary,
    intro: service.longDescription?.trim() || meta?.intro || summary,
    outcomes: meta?.outcomes ?? features.slice(0, 6),
    process: meta?.process ?? fallbackProcess,
    features,
    related: meta?.related ?? [],
    id: service.id,
    title: service.label,
    shortTitle: service.shortLabel,
    seoTitle: service.seoTitle?.trim() || service.label,
    seoDescription: service.seoDescription?.trim() || summary,
    seoKeywords:
      service.seoKeywords && service.seoKeywords.length > 0 ? service.seoKeywords : [service.label, service.shortLabel],
  }
}

export function toMarketingServices(services: readonly MarketingServiceInput[]): MarketingService[] {
  return services.map((service, index) => toMarketingService(service, index))
}
