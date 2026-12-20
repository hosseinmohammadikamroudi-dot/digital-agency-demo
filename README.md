# نمونه وب‌سایت آژانس دیجیتال

پروژه یک نمونه تعاملی فارسی برای معرفی خدمات، دریافت برآورد اولیه و نمایش چرخه سفارش یک آژانس دیجیتال است. این نسخه یک دموی کاملاً فرانت‌اندی است و اطلاعات را در `localStorage` همان مرورگر نگه می‌دارد.

## فناوری‌ها

- React 19 + TypeScript
- Vite 7
- Tailwind CSS 4 (`@tailwindcss/vite`)
- lucide-react
- Vitest + jsdom برای تست‌ها
- ESLint 10 + typescript-eslint + Prettier
- GitHub Actions برای CI

## اجرا و بررسی

پیش‌نیازها: Node.js نسخه 20.19 یا جدیدتر و npm.

```bash
npm install
npm run dev
```

اسکریپت‌های موجود:

| دستور | توضیح |
| --- | --- |
| `npm run dev` | اجرای محلی Vite |
| `npm run typecheck` | بررسی نوع‌ها با TypeScript |
| `npm run lint` | اجرای ESLint |
| `npm run lint:fix` | رفع خودکار خطاهای قابل اصلاح ESLint |
| `npm run format` | قالب‌بندی فایل‌ها با Prettier |
| `npm run format:check` | بررسی قالب‌بندی بدون تغییر فایل‌ها |
| `npm test` | اجرای تست‌های Vitest |
| `npm run test:watch` | اجرای تست‌ها در حالت watch |
| `npm run build` | بررسی نوع‌ها و ساخت نسخه انتشار در `dist/` |
| `npm run preview` | پیش‌نمایش نسخه ساخته‌شده |

برای ساخت و بررسی نسخه انتشار:

```bash
npm run lint
npm run format:check
npm run typecheck
npm test
npm run build
npm run preview
```

گردش‌کار CI در `.github/workflows/ci.yml` قرار دارد و در push به `main` و pull requestها همین مراحل lint، format:check، typecheck، test و build را اجرا می‌کند.

## صفحات و مسیرها

### صفحات عمومی

- `/` — صفحه اصلی، معرفی خدمات (هر هفت خدمت از کاتالوگ مرکزی)، مسیرهای رشد و دعوت به شروع برآورد
- `/services` و `/services/:slug` — فهرست و جزئیات هفت خدمت: طراحی و توسعه وب‌سایت، طراحی UI/UX، سئو، تولید محتوا، بازاریابی دیجیتال، پشتیبانی و آموزش
- `/portfolio` و `/portfolio/:slug` — شش نمونه‌کار مفهومی و صفحه جزئیات هرکدام
- `/pricing` — پلن‌های پایه، حرفه‌ای و سازمانی و اصول قیمت‌گذاری
- `/estimate` — ویزارد تعاملی برآورد و ثبت سفارش نمایشی
- `/process` — مراحل همکاری
- `/about` — درباره ما
- `/blog` و `/blog/:slug` — مقاله‌های راهنما (مقاله‌های استاتیک و مقاله‌های منتشرشده از پنل مدیریت)
- `/faq` — پرسش‌های متداول
- `/contact` — راه‌های ارتباطی و شروع گفت‌وگو

### پنل مشتری (`/account`)

- `/account` — نمای کلی سفارش‌ها، پروژه‌های فعال و خلاصه مالی
- `/account/estimates` — برآوردهای ذخیره‌شده از ویزارد
- `/account/orders` و `/account/orders/:id` — فهرست و جزئیات سفارش‌ها، اقلام مالی، پاسخ‌های نیازسنجی، مراحل پروژه، پیام‌ها، فایل‌ها و پرداخت‌های آزمایشی
- `/account/projects`، `/account/contracts`، `/account/invoices`، `/account/payments`، `/account/files`، `/account/messages`، `/account/profile`

### پنل مدیریت (`/admin`)

- `/admin` — داشبورد و امکان ساخت سفارش آزمایشی
- `/admin/customers` — مشتریان استخراج‌شده از سفارش‌ها
- `/admin/orders` — جست‌وجو، فیلتر وضعیت/پرداخت/بازه زمانی، مرتب‌سازی، تغییر وضعیت و بررسی جزئیات سفارش انتخاب‌شده (`?selected=ORDER_ID`)
- `/admin/projects` — مدیریت درصد پیشرفت پروژه‌ها
- `/admin/services` — ویرایش عنوان و توضیح خدمات و فعال/غیرفعال‌کردن آن‌ها برای ویزارد
- `/admin/pricing` — ویرایش تعرفه پایه خدمات
- `/admin/wizard` — فرم‌ساز پرسش‌ها: ویرایش عنوان، فعال/غیرفعال‌کردن، افزودن پرسش متنی/عددی/انتخابی و تعیین «اثر قیمت» برای پرسش عددی سفارشی
- `/admin/content` — مدیریت فهرست محتوا، افزودن پیش‌نویس و تغییر وضعیت انتشار
- `/admin/roles` — نمایش نقش‌ها و ماتریس دسترسی پیشنهادی
- `/admin/settings` — وضعیت محیط و پاک‌سازی داده‌های نمایشی (`clearDemoData`)

## معماری داده و منطق

### موتور قیمت‌گذاری مرکزی

منطق قیمت‌گذاری در `src/data/pricing.ts` متمرکز شده و تنها منبع حقیقت برای خدمات، پرسش‌ها، امکانات و محاسبات است:

- هفت خدمت پایه، ۲۳ پرسش پیش‌فرض (دست‌کم یک پرسش برای هر خدمت)، امکانات مکمل و ضریب سه پلن (`essential` ۰٫۹، `professional` ۱، `enterprise` ۱٫۳)
- تخفیف بسته چندخدمتی: ۳٪ برای دو خدمت و ۷٪ برای سه خدمت و بیشتر
- توابع `calculateQuote`، `quoteToLineItems` (با ردیف‌های شفاف `plan-adjustment` و `package-discount`)، `getEffectiveServices`، `getEffectiveQuestions` و `resolveAnswers`
- ویزارد (`src/components/EstimateWizard.tsx`) از همین موتور استفاده می‌کند؛ پیش از محاسبه، پاسخ‌های خالی با مقادیر پیش‌فرض پرسش‌های فعال پر می‌شوند و همین مجموعه پاسخ‌ها در برآورد ذخیره‌شده و سفارش ثبت می‌شود
- تغییر عنوان یا وضعیت پرسش‌ها و تعرفه‌ها از پنل مدیریت روی محاسبات بعدی ویزارد اعمال می‌شود؛ اسناد قبلی بازنویسی نمی‌شوند

### ماژول‌های داده

- `src/data/siteContent.ts` — محتوای استاتیک سایت؛ خدمات و پلن‌ها از کاتالوگ مرکزی مشتق می‌شوند
- `src/data/adminStore.ts` — ذخیره‌سازی تنظیمات نمایشی مدیریت و ادغام typed با مقادیر پیش‌فرض (`getEffectiveServices` / `getEffectiveQuestions`)
- `src/data/demoStore.ts` — سفارش‌ها، پیام‌ها، فایل‌ها، پرداخت‌های آزمایشی و مدل `DemoOrder`
- `src/data/estimates.ts` — ذخیره و خواندن برآوردهای دمو (`saveDemoEstimate` / `getSavedEstimates`)
- `src/data/blog.ts` — ادغام مقاله‌های استاتیک با مقاله‌های مدیریتی (`mergeBlogArticles`)؛ فقط موارد با وضعیت `published` در وبلاگ عمومی دیده می‌شوند
- `src/data/orderAnswers.ts` — گروه‌بندی پاسخ‌های نیازسنجی برای نمایش در پنل‌ها (`describeOrderAnswers`)
- `src/data/orderWorkflow.ts` — ساخت به‌روزرسانی‌های وضعیت و پیشرفت سفارش
- `src/data/storageKeys.ts` — کلیدهای `localStorage` و `clearDemoData()` / `DEMO_DATA_KEYS`
- `src/data/siteConfig.ts` — نام برند، ایمیل تماس و شبکه‌های اجتماعی
- `src/lib/orderFilters.ts` — فیلترها و مرتب‌سازی خالص سفارش‌ها برای پنل مدیریت

### کلیدهای ذخیره‌سازی مرورگر

- `agency-theme` — انتخاب تم روشن/تاریک
- `agency-demo-orders` — سفارش‌ها (مشترک بین پنل مشتری و مدیریت)
- `agency-demo-estimates` — برآوردهای ذخیره‌شده
- `agency-demo-customer-profile` — پروفایل نمایشی مشتری
- `agency-demo-notifications-read` — شناسه اعلان‌های خوانده‌شده
- `agency-admin-services`، `agency-admin-questions`، `agency-admin-articles`، `agency-admin-roles` — تنظیمات پنل مدیریت

## پایدارسازی فاز صفر

- راه‌اندازی Git، ESLint، Prettier، Vitest و CI
- رفع خطاهای شناخته‌شده typecheck و یکپارچه‌سازی داده‌های تکراری خدمات در کاتالوگ واحد
- استخراج موتور قیمت‌گذاری به `src/data/pricing.ts` و اتصال کامل ویزارد، برآوردهای ذخیره‌شده و سفارش‌ها به آن
- اتصال پرسش‌های سفارشی عددی دارای «اثر قیمت» به محاسبه (پرسش‌های متنی و انتخابی سفارشی در ویزارد ثبت و در پاسخ‌های سفارش ذخیره می‌شوند، اما مبلغ را تغییر نمی‌دهند)
- شکستن فایل‌های بزرگ `src/pages/AdminPortal.tsx`، `src/pages/CustomerPortal.tsx`، `src/pages/MarketingPages.tsx` و `src/components/PhaseSixTools.tsx` به ماژول‌های کوچک‌تر
- افزودن `ErrorBoundary` دور کل برنامه و نمایش پیام خطای قابل‌بازیابی
- رفع پرش تم در بارگذاری اولیه (FOUC): اسکریپت inline در `index.html` تم را پیش از رندر React تنظیم می‌کند و `meta[name="theme-color"]` با تم هم‌گام می‌شود
- افزایش نسخه کش Service Worker به `digital-agency-demo-v2`
- حذف ایمیل و شبکه‌های اجتماعی جعلی؛ اطلاعات تماس از `siteConfig` خوانده می‌شود
- مرکزیت پاک‌سازی داده‌های دمو در `/admin/settings` با `clearDemoData()`

## تنظیمات پیش از انتشار

- **ایمیل تماس:** متغیر محیطی `VITE_CONTACT_EMAIL` را هنگام build تنظیم کنید (مثلاً در `.env.production`). اگر تنظیم نشود، ایمیل در صفحه تماس و فوتر نمایش داده نمی‌شود و پیام جایگزین دیده می‌شود.
- **شبکه‌های اجتماعی:** آرایه `socialLinks` در `src/data/siteConfig.ts` ابتدا خالی است تا لینک واقعی اضافه شود.
- **نام برند:** «استودیو دیجیتال» یک نام نمایشی است؛ برای انتشار واقعی در `siteConfig`، `package.json`، `index.html` و `manifest.webmanifest` جایگزین شود.
- **SPA fallback:** روی هاست باید همه مسیرهای ناشناخته (مانند `/services/...`، `/portfolio/...`، `/admin/...`) به `index.html` بازنویسی شوند.
- **فونت:** Vazirmatn از Google Fonts بارگیری می‌شود؛ برای اجرای کاملاً آفلاین یا مطابق شبکه هدف، فونت را به‌صورت محلی در پروژه قرار دهید.
- **محتوا:** نمونه‌کارها (دُرسا، آرنیکا، ویرا، راوا، NOVA و مهر) مفهومی هستند و سوابق واقعی مشتری محسوب نمی‌شوند. مقاله‌های مدیریتی بدون متن کامل با خلاصه یا متن جایگزین نمایش داده می‌شوند؛ ویرایشگر متن کامل مقاله در این نسخه وجود ندارد.

## محدودیت‌های نسخه نمایشی

- بک‌اند، دیتابیس، حساب کاربری واقعی، احراز هویت، RBAC امن، پیام‌رسانی سمت سرور، ایمیل، SMS، پرداخت بانکی و AI واقعی پیاده‌سازی نشده‌اند.
- همه داده‌ها در `localStorage` همان مرورگر ذخیره می‌شوند و بین دستگاه‌ها یا مرورگرها همگام نمی‌شوند. پنل مدیریت و پنل مشتری بدون احراز هویت واقعی قابل دسترسی‌اند.
- پرداخت‌ها و فاکتورها صرفاً رکوردهای آزمایشی هستند؛ به درگاه بانکی متصل نیستند و اعتبار مالیاتی یا حسابداری ندارند.
- بارگذاری فایل فقط نام، نوع و اندازه فایل را در مرورگر ثبت می‌کند و محتوای فایل ذخیره یا آپلود نمی‌شود.
- قراردادها پیش‌نویس نمایشی هستند و امضای دیجیتال یا اعتبار حقوقی ندارند.
- اعداد و تعرفه‌های قیمت‌گذاری نمونه‌اند و تعرفه واقعی بازار یا پیشنهاد قطعی محسوب نمی‌شوند.
- اعلان‌ها و دستیار گفت‌وگویی از داده‌ها و قواعد محلی و بدون مدل زبانی یا Push واقعی کار می‌کنند.
- PWA فقط پوسته استاتیک را کش می‌کند و همگام‌سازی پس‌زمینه، Push Notification یا ارسال فرم آفلاین ندارد. Service Worker فقط در build تولیدی ثبت می‌شود.

## ساختار پروژه

```text
public/
  sw.js                     # Service Worker با کش نسخه‌بندی‌شده
  manifest.webmanifest
.github/workflows/ci.yml
src/
  App.tsx                   # مسیریابی دستی بر اساس pathname، عنوان صفحه و تم
  main.tsx                  # ریشه React، ErrorBoundary و ثبت Service Worker
  styles.css
  components/
    ErrorBoundary.tsx
    EstimateWizard.tsx
    PhaseSixTools.tsx
    SectionHeading.tsx
    SiteFooter.tsx
    SiteHeader.tsx
    tools/                  # جست‌وجو، اعلان‌ها، دستیار و قواعد/تست‌های آن‌ها
    wizard/                 # مراحل و اجزای ویزارد
  data/
    pricing.ts              # موتور مرکزی قیمت‌گذاری و کاتالوگ خدمات/پرسش‌ها
    adminStore.ts
    demoStore.ts
    estimates.ts
    blog.ts
    orderAnswers.ts
    orderWorkflow.ts
    siteContent.ts
    siteConfig.ts
    storageKeys.ts
    *.test.ts
  lib/
    orderFilters.ts
    orderFilters.test.ts
  pages/
    HomePage.tsx
    MarketingPages.tsx
    marketing/              # صفحات عمومی و اجزای مشترک بازاریابی
    CustomerPortal.tsx
    customer/               # صفحات پنل مشتری
    AdminPortal.tsx
    admin/                  # صفحات پنل مدیریت و اجزای مشترک
```
