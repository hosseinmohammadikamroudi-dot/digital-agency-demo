# پلتفرم آژانس دیجیتال

پروژه یک نمونه تعاملی فارسی برای معرفی خدمات، دریافت برآورد اولیه و مدیریت چرخه سفارش آژانس دیجیتال است. فاز ۱ بک‌اند واقعی شامل احراز هویت پیامکی، کاتالوگ خدمات، موتور قیمت‌گذاری مشترک، برآوردها، سفارش‌ها، پیام‌ها، فایل‌ها، پرداخت و پنل مدیریت سفارش‌ها پیاده‌سازی و به فرانت‌اند متصل شده است.

پنل مشتری (`/account`) و بخش‌های سفارش، مشتری، پروژه و داشبورد پنل مدیریت (`/admin`) اکنون روی API واقعی کار می‌کنند: ورود با کد یک‌بارمصرف پیامکی، ثبت و ذخیره برآورد، ایجاد و پیگیری سفارش، گفت‌وگو، آپلود/دانلود فایل، پرداخت دستی یا آنلاین و تأیید پرداخت دستی. صفحات مدیریت خدمات، تعرفه، فرم‌ساز ویزارد، محتوا و نقش‌ها در این نسخه همچنان نمایشی و مبتنی بر `localStorage` هستند و اتصال آن‌ها به API در فاز بعدی انجام می‌شود.

## ساختار مخزن

این پروژه یک monorepo با npm workspaces است:

```text
apps/
  web/                      # فرانت‌اند React + Vite
  api/                      # بک‌اند Fastify + TypeScript + Drizzle
packages/
  shared/                   # موتور قیمت‌گذاری، ثابت‌ها و اسکیمای Zod مشترک
infra/
  postgres/init/            # اسکریپت ساخت دیتابیس تست در PostgreSQL
docker-compose.yml          # PostgreSQL، Redis و MinIO برای توسعه محلی
```

- `@agency/web` — نسخه `0.7.0`
- `@agency/api` — نسخه `0.1.0`
- `@agency/shared` — نسخه `0.1.0`

## فناوری‌ها

### فرانت‌اند

- React 19 + TypeScript
- Vite 7
- Tailwind CSS 4 (`@tailwindcss/vite`)
- TanStack Query v5 برای داده‌های سرور و mutationها
- lucide-react
- Vitest + jsdom برای تست‌ها

### بک‌اند

- Node.js + TypeScript + Fastify 5
- Zod + `fastify-type-provider-zod` + OpenAPI/Swagger
- PostgreSQL + Drizzle ORM
- Redis (کد یک‌بارمصرف، نشست، محدودیت نرخ)
- S3 سازگار (MinIO) برای آپلود فایل با لینک امضاشده
- درگاه‌های پرداخت زرین‌پال (v4) و آیدی‌پی (v1.1)
- سرویس‌های پیامک کاوه‌نگار و فراپیامک (و حالت mock برای توسعه/تست)

### ابزارها

- ESLint 10 + typescript-eslint + Prettier
- Vitest برای تست‌های واحد و یکپارچه
- GitHub Actions برای CI

## اجرا و بررسی

پیش‌نیازها: Node.js نسخه 20.19 یا جدیدتر، npm، Docker (برای PostgreSQL، Redis و MinIO).

```bash
npm install
npm run infra:up          # راه‌اندازی PostgreSQL، Redis و MinIO
cp apps/api/.env.example apps/api/.env
npm run db:migrate        # اعمال مهاجرت‌ها
npm run db:seed           # داده‌های اولیه کاتالوگ، نقش‌ها و مدیر
npm run dev:api           # API روی http://localhost:4000
npm run dev:web           # فرانت‌اند روی http://localhost:5173
```

در حالت توسعه، پاسخ درخواست کد پیامکی در صورت فعال بودن `EXPOSE_OTP_IN_DEV=true` فیلد `devCode` را برمی‌گرداند و پیامک در provider از نوع `mock` ثبت می‌شود.

مستندات OpenAPI در `http://localhost:4000/docs` (و JSON در `/docs/json`) در دسترس است. پروکسی Vite مسیرهای `/api` را به `http://localhost:4000` هدایت می‌کند.

### اسکریپت‌های موجود

| دستور | توضیح |
| --- | --- |
| `npm run dev` | اجرای محلی فرانت‌اند Vite |
| `npm run dev:web` | اجرای محلی فرانت‌اند Vite |
| `npm run dev:api` | اجرای API با watch mode |
| `npm run build` | ساخت نسخه انتشار فرانت‌اند و API |
| `npm run typecheck` | بررسی نوع‌ها در همه workspaceها |
| `npm run lint` | اجرای ESLint |
| `npm run lint:fix` | رفع خودکار خطاهای قابل اصلاح ESLint |
| `npm run format` | قالب‌بندی فایل‌ها با Prettier |
| `npm run format:check` | بررسی قالب‌بندی بدون تغییر فایل‌ها |
| `npm test` | اجرای تست‌های همه workspaceها |
| `npm run test:watch` | اجرای تست‌های فرانت‌اند در حالت watch |
| `npm run db:generate` | تولید مهاجرت Drizzle از تغییرات schema |
| `npm run db:migrate` | اعمال مهاجرت‌های دیتابیس |
| `npm run db:seed` | درج داده‌های اولیه (کاتالوگ، نقش‌ها و مدیر) |
| `npm run db:studio` | اجرای Drizzle Studio |
| `npm run infra:up` | راه‌اندازی سرویس‌های Docker Compose |
| `npm run infra:down` | توقف سرویس‌های Docker Compose |

### تست‌ها

تست‌های `@agency/shared` و `@agency/web` به سرویس خارجی نیاز ندارند. تست‌های یکپارچه `@agency/api` به PostgreSQL و Redis نیاز دارند:

```bash
docker compose up -d postgres redis
TEST_DATABASE_URL=postgres://agency:agency_dev@localhost:5432/agency_test \
TEST_REDIS_URL=redis://localhost:6379/1 \
npm test
```

اسکریپت `infra/postgres/init/01-create-test-db.sql` دیتابیس `agency_test` را هنگام اولین راه‌اندازی کانتینر می‌سازد. تست‌ها خودشان مهاجرت‌ها و seed را روی دیتابیس تست اعمال می‌کنند و بین تست‌ها داده‌ها را پاک‌سازی می‌کنند.

CI در `.github/workflows/ci.yml` سرویس‌های PostgreSQL و Redis را بالا می‌آورد، دیتابیس تست را می‌سازد، مهاجرت و seed را روی دیتابیس توسعه اجرا می‌کند و سپس lint، format:check، typecheck، test و build را اجرا می‌کند.

## API بک‌اند (فاز ۱)

### قابلیت‌های پیاده‌سازی‌شده

- **احراز هویت پیامکی:** درخواست کد ۶ رقمی، محدودیت نرخ و فاصله ارسال مجدد، هش کد در Redis، محدودیت تلاش، صدور توکن نشست مات (opaque) با ذخیره هش SHA-256 در دیتابیس، خروج و پروفایل کاربر
- **کاتالوگ:** خدمات، پرسش‌های ویزارد و پلن‌ها از دیتابیس؛ seed اولیه از کاتالوگ مشترک `@agency/shared`
- **موتور قیمت‌گذاری مشترک:** منطق قیمت‌گذاری در `packages/shared/src/pricing.ts` قرار دارد و هم فرانت‌اند و هم API از آن استفاده می‌کنند
- **برآوردها:** ذخیره برآورد کاربر با پاسخ‌های نرمال‌شده و snapshot قیمت، فهرست و جزئیات برآورد فقط برای صاحب آن
- **سفارش‌ها:** ثبت مستقیم یا تبدیل برآورد (هر برآورد یک بار)، اقلام مالی، پاسخ‌های نیازسنجی، مراحل پیش‌فرض، پیام خوش‌آمد سیستمی، فهرست و جزئیات با کنترل دسترسی مشتری/مدیر
- **گردش‌کار سفارش:** تغییر وضعیت توسط کاربر دارای مجوز `orders`، محاسبه درصد پیشرفت، تکمیل مراحل در وضعیت `completed`، پیام سیستمی خودکار
- **گفت‌وگو و فایل:** ارسال پیام دوطرفه در سفارش، دریافت لینک امضاشده PUT برای آپلود مستقیم روی S3، ثبت فایل روی سفارش و دریافت لینک دانلود موقت با کنترل دسترسی
- **پرداخت:** ایجاد پرداخت دستی یا آنلاین (زرین‌پال/آیدی‌پی)، تبدیل تومان به ریال، تأیید callback، ثبت پرداخت موفق و صدور فاکتور، ثبت پیام سیستمی، جلوگیری از پردازش تکراری و کنترل مبلغ در برابر مانده سفارش؛ در نبود درگاه، پرداخت دستی با وضعیت در انتظار تأیید ثبت می‌شود و مدیر دارای مجوز می‌تواند آن را از پنل تأیید کند
- **پنل مدیریت سفارش‌ها:** فهرست همه سفارش‌ها همراه با اطلاعات مشتری و جمع پرداخت‌شده/مانده (`?details=true`)، تغییر وضعیت، ثبت درصد پیشرفت، بررسی پاسخ‌های نیازسنجی و تأیید پرداخت دستی (`POST /orders/:id/payments/:paymentId/confirm`)
- **زیرساخت:** لاگ ساختاریافته، Helmet، CORS، محدودیت نرخ مبتنی بر Redis، بررسی سلامت `/health` و `/health/live` و `/health/ready`، مستندات Swagger، مدیریت خطای یکپارچه با پیام فارسی و کد خطای انگلیسی

### مسیرهای اصلی

| متد | مسیر | توضیح |
| --- | --- | --- |
| GET | `/health`, `/health/live`, `/health/ready` | بررسی سلامت و آمادگی |
| POST | `/api/v1/auth/otp/request` | درخواست کد پیامکی |
| POST | `/api/v1/auth/otp/verify` | تأیید کد و دریافت توکن |
| POST | `/api/v1/auth/logout` | خروج از حساب |
| GET/PATCH | `/api/v1/auth/me` | دریافت/ویرایش پروفایل |
| GET | `/api/v1/catalog/services` | فهرست خدمات فعال |
| GET | `/api/v1/catalog/questions?service=` | فهرست پرسش‌ها |
| GET | `/api/v1/catalog/plans` | فهرست پلن‌ها |
| POST | `/api/v1/quotes/calculate` | محاسبه برآورد قیمت |
| POST/GET | `/api/v1/estimates` | ثبت/فهرست برآوردها |
| GET | `/api/v1/estimates/:id` | جزئیات برآورد |
| POST/GET | `/api/v1/orders` | ثبت/فهرست سفارش‌ها (فیلترها و `details=true` برای جزئیات کامل) |
| GET | `/api/v1/orders/:id` | جزئیات سفارش |
| PATCH | `/api/v1/orders/:id/status` | تغییر وضعیت/پیشرفت سفارش (مجوز `orders`) |
| POST | `/api/v1/orders/:id/messages` | ارسال پیام |
| POST | `/api/v1/orders/:id/files` | ثبت فایل روی سفارش |
| GET | `/api/v1/orders/:id/files/:fileId/download` | دریافت لینک امضاشده دانلود فایل |
| POST | `/api/v1/orders/:id/payments` | ایجاد پرداخت |
| POST | `/api/v1/orders/:id/payments/:paymentId/confirm` | تأیید پرداخت دستی (مجوز `orders`) |
| GET | `/api/v1/payments/callback/zarinpal` | بازگشت از زرین‌پال |
| GET | `/api/v1/payments/callback/idpay` | بازگشت از آیدی‌پی |
| POST | `/api/v1/uploads/presign` | دریافت لینک آپلود مستقیم |

قالب خطاها به صورت `{ "error": { "code", "message", "details?" } }` است؛ `message` فارسی و `code` انگلیسی است.

### معماری داده

- `packages/shared/src/pricing.ts` — موتور قیمت‌گذاری مرکزی: هفت خدمت پایه، ۲۳ پرسش پیش‌فرض، امکانات مکمل، ضریب سه پلن (`essential` ۰٫۹، `professional` ۱، `enterprise` ۱٫۳)، تخفیف بسته چندخدمتی (۳٪ برای دو خدمت و ۷٪ برای سه خدمت و بیشتر) و توابع `calculateQuote`، `quoteToLineItems`، `resolveAnswers`
- `packages/shared/src/schemas.ts` — اسکیمای Zod درخواست‌ها و پاسخ‌های API و تایپ‌های مشترک
- `packages/shared/src/constants.ts` — نقش‌ها، مجوزها، وضعیت‌ها و کاتالوگ پلن
- `apps/api/src/db/schema.ts` — جداول Drizzle: نقش‌ها و مجوزها، کاربران، نشست‌ها، خدمات و پرسش‌ها، پلن‌ها، برآوردها، سفارش‌ها و اقلام وابسته، پرداخت‌ها، فاکتورها، قراردادها و مقاله‌ها
- `apps/api/drizzle/` — مهاجرت‌های SQL تولیدشده و قابل commit
- `apps/api/src/services/` — منطق احراز هویت، کاتالوگ، برآوردها، سفارش‌ها و پرداخت‌ها
- `apps/api/src/providers/` — انتزاع و پیاده‌سازی SMS، ذخیره‌سازی S3 و درگاه‌های پرداخت

### متغیرهای محیطی

فایل نمونه در `apps/api/.env.example` قرار دارد. مهم‌ترین متغیرها:

- `DATABASE_URL`، `REDIS_URL`، `REDIS_PREFIX`
- `PUBLIC_WEB_URL`، `PUBLIC_API_URL`، `CORS_ORIGIN`، `API_PREFIX`
- `ENABLE_DOCS`، `TRUST_PROXY`، `SESSION_TTL_DAYS`
- `OTP_TTL_SECONDS`، `OTP_RESEND_COOLDOWN_SECONDS`، `OTP_MAX_ATTEMPTS`، `OTP_RATE_LIMIT_MAX`، `OTP_RATE_LIMIT_WINDOW_SECONDS`، `EXPOSE_OTP_IN_DEV`
- `SMS_PROVIDER` (`mock` | `kavenegar` | `farapayamak`) و کلیدهای مربوطه
- `S3_ENDPOINT`، `S3_REGION`، `S3_ACCESS_KEY`، `S3_SECRET_KEY`، `S3_BUCKET`، `S3_FORCE_PATH_STYLE`، `S3_PUBLIC_URL`
- `ZARINPAL_MERCHANT_ID`، `ZARINPAL_SANDBOX`، `IDPAY_MERCHANT_ID`، `IDPAY_SANDBOX`
- `SEED_ADMIN_PHONE` (پیش‌فرض در توسعه: `09120000000`)

در `NODE_ENV=production` استفاده از `SMS_PROVIDER=mock` یا `EXPOSE_OTP_IN_DEV=true` توسط اعتبارسنجی محیطی رد می‌شود.

## صفحات و مسیرهای فرانت‌اند

### صفحات عمومی

- `/` — صفحه اصلی، معرفی خدمات (هر هفت خدمت از کاتالوگ مرکزی)، مسیرهای رشد و دعوت به شروع برآورد
- `/services` و `/services/:slug` — فهرست و جزئیات هفت خدمت: طراحی و توسعه وب‌سایت، طراحی UI/UX، سئو، تولید محتوا، بازاریابی دیجیتال، پشتیبانی و آموزش
- `/portfolio` و `/portfolio/:slug` — شش نمونه‌کار مفهومی و صفحه جزئیات هرکدام
- `/pricing` — پلن‌های پایه، حرفه‌ای و سازمانی و اصول قیمت‌گذاری
- `/estimate` — ویزارد تعاملی برآورد با کاتالوگ سرور؛ ذخیره برآورد یا ثبت سفارش پس از ورود و بازیابی پیش‌نویس پس از بازگشت از صفحه ورود
- `/login` — ورود یا ثبت‌نام با شماره موبایل و کد یک‌بارمصرف پیامکی (نمایش کد در حالت توسعه) و هدایت امن به مسیر بازگشت
- `/process` — مراحل همکاری
- `/about` — درباره ما
- `/blog` و `/blog/:slug` — مقاله‌های راهنما (مقاله‌های استاتیک و مقاله‌های منتشرشده از پنل مدیریت)
- `/faq` — پرسش‌های متداول
- `/contact` — راه‌های ارتباطی و شروع گفت‌وگو

### پنل مشتری (`/account`) — متصل به API

ورود به تمام مسیرهای `/account` از طریق `/login` و با کد یک‌بارمصرف انجام می‌شود و هر مشتری فقط داده‌های خود را می‌بیند.

- `/account` — نمای کلی سفارش‌ها، پروژه‌های فعال و خلاصه مالی از API
- `/account/estimates` — برآوردهای ذخیره‌شده در سرور و تبدیل آن‌ها به سفارش
- `/account/orders` و `/account/orders/:id` — فهرست و جزئیات سفارش‌ها، اقلام مالی، پاسخ‌های نیازسنجی، مراحل پروژه، پیام‌ها، آپلود/دانلود فایل‌ها، پرداخت دستی یا آنلاین و فاکتورها
- `/account/projects`، `/account/contracts`، `/account/invoices`، `/account/payments`، `/account/files`، `/account/messages`، `/account/profile` — همه بر اساس داده‌های واقعی حساب (قراردادها در صورت نبود قرارداد، حالت خالی و یادداشت فاز بعد را نشان می‌دهند و ویرایش پروفایل از طریق API است)

### پنل مدیریت (`/admin`) — سفارش‌ها متصل به API

ورود به `/admin` نیازمند حساب با نقش/مجوز مدیریتی است؛ کاربر عادی پیام عدم دسترسی می‌بیند.

- `/admin` — داشبورد واقعی از سفارش‌ها و پرداخت‌های سرور
- `/admin/customers` — مشتریان گروه‌بندی‌شده بر اساس حساب کاربری سفارش‌ها (نام، شماره، تعداد سفارش، ارزش و پرداخت‌شده)
- `/admin/orders` — جست‌وجو، فیلتر وضعیت/پرداخت/بازه زمانی، مرتب‌سازی، تغییر وضعیت، بررسی جزئیات سفارش انتخاب‌شده (`?selected=ORDER_ID`)، مشاهده پاسخ‌های نیازسنجی و پرداخت‌ها و تأیید پرداخت دستی
- `/admin/projects` — ثبت درصد پیشرفت پروژه‌های در حال اجرا/تحویل‌شده در سرور
- `/admin/services`، `/admin/pricing`، `/admin/wizard`، `/admin/content`، `/admin/roles` — در این فاز همچنان نمایشی و مبتنی بر `localStorage` مرورگر (CRUD کاتالوگ و محتوا در فاز بعد)
- `/admin/settings` — وضعیت اتصال سرویس‌ها و پاک‌سازی داده‌های نمایشی (`clearDemoData`) بدون حذف داده‌های سرور

## ماژول‌های داده فرانت‌اند (نسخه نمایشی)

- `apps/web/src/data/pricing.ts` — بازصدور موتور قیمت‌گذاری از `@agency/shared/pricing`
- `apps/web/src/data/siteContent.ts` — محتوای استاتیک سایت؛ خدمات و پلن‌ها از کاتالوگ مرکزی مشتق می‌شوند
- `apps/web/src/data/adminStore.ts` — ذخیره‌سازی تنظیمات نمایشی مدیریت و ادغام typed با مقادیر پیش‌فرض (`getEffectiveServices` / `getEffectiveQuestions`) برای صفحات کاتالوگ/محتوا/نقش‌ها
- `apps/web/src/data/portalOrder.ts` — مدل `PortalOrder` و آداپتور `toPortalOrder` برای تبدیل سفارش‌های API به نمای پنل‌ها، فرمت‌کننده‌های پول/تاریخ/حجم فایل و برچسب‌های وضعیت پرداخت
- `apps/web/src/data/demoStore.ts` — مدل و داده‌های آزمایشی قدیمی (`DemoOrder`) که فقط در تست‌ها و helperهای legacy استفاده می‌شود؛ سفارش‌های واقعی از API می‌آیند
- `apps/web/src/data/estimates.ts` — ذخیره و خواندن برآوردهای دمو (`saveDemoEstimate` / `getSavedEstimates`) برای سازگاری با تست‌های قبلی؛ برآوردهای واقعی در سرور ذخیره می‌شوند
- `apps/web/src/data/blog.ts` — ادغام مقاله‌های استاتیک با مقاله‌های مدیریتی (`mergeBlogArticles`)؛ فقط موارد با وضعیت `published` در وبلاگ عمومی دیده می‌شوند
- `apps/web/src/data/orderAnswers.ts` — گروه‌بندی پاسخ‌های نیازسنجی برای نمایش در پنل‌ها (`describeOrderAnswers`)
- `apps/web/src/data/orderWorkflow.ts` — ساخت به‌روزرسانی‌های وضعیت و پیشرفت سفارش
- `apps/web/src/data/storageKeys.ts` — کلیدهای `localStorage` و `clearDemoData()` / `DEMO_DATA_KEYS`
- `apps/web/src/data/siteConfig.ts` — نام برند، ایمیل تماس و شبکه‌های اجتماعی
- `apps/web/src/lib/orderFilters.ts` — فیلترها و مرتب‌سازی خالص سفارش‌ها برای پنل مدیریت

### کلیدهای ذخیره‌سازی مرورگر

- `agency-theme` — انتخاب تم روشن/تاریک
- `agency-session` — توکن نشست API پس از ورود با کد یک‌بارمصرف
- `agency-estimate-draft` — پیش‌نویس ویزارد برآورد در `sessionStorage` (برای بازیابی پس از ورود)
- `agency-demo-notifications-read` — شناسه اعلان‌های خوانده‌شده
- `agency-admin-services`، `agency-admin-questions`، `agency-admin-articles`، `agency-admin-roles` — تنظیمات نمایشی صفحات مدیریت کاتالوگ/محتوا/نقش‌ها
- `agency-demo-orders`، `agency-demo-estimates`، `agency-demo-customer-profile` — کلیدهای قدیمی نسخه نمایشی که در صورت وجود با `clearDemoData()` پاک می‌شوند

## پایدارسازی فاز صفر

- راه‌اندازی Git، ESLint، Prettier، Vitest و CI
- رفع خطاهای شناخته‌شده typecheck و یکپارچه‌سازی داده‌های تکراری خدمات در کاتالوگ واحد
- استخراج موتور قیمت‌گذاری به `packages/shared/src/pricing.ts` و اتصال کامل ویزارد، برآوردهای ذخیره‌شده و سفارش‌ها به آن
- اتصال پرسش‌های سفارشی عددی دارای «اثر قیمت» به محاسبه (پرسش‌های متنی و انتخابی سفارشی در ویزارد ثبت و در پاسخ‌های سفارش ذخیره می‌شوند، اما مبلغ را تغییر نمی‌دهند)
- شکستن فایل‌های بزرگ `AdminPortal.tsx`، `CustomerPortal.tsx`، `MarketingPages.tsx` و `PhaseSixTools.tsx` به ماژول‌های کوچک‌تر
- افزودن `ErrorBoundary` دور کل برنامه و نمایش پیام خطای قابل‌بازیابی
- رفع پرش تم در بارگذاری اولیه (FOUC): اسکریپت inline در `index.html` تم را پیش از رندر React تنظیم می‌کند و `meta[name="theme-color"]` با تم هم‌گام می‌شود
- افزایش نسخه کش Service Worker به `digital-agency-demo-v2`
- حذف ایمیل و شبکه‌های اجتماعی جعلی؛ اطلاعات تماس از `siteConfig` خوانده می‌شود
- مرکزیت پاک‌سازی داده‌های دمو در `/admin/settings` با `clearDemoData()`

## تنظیمات پیش از انتشار

- **ایمیل تماس:** متغیر محیطی `VITE_CONTACT_EMAIL` را هنگام build تنظیم کنید (مثلاً در `apps/web/.env.production`). اگر تنظیم نشود، ایمیل در صفحه تماس و فوتر نمایش داده نمی‌شود و پیام جایگزین دیده می‌شود.
- **شبکه‌های اجتماعی:** آرایه `socialLinks` در `apps/web/src/data/siteConfig.ts` ابتدا خالی است تا لینک واقعی اضافه شود.
- **نام برند:** «استودیو دیجیتال» یک نام نمایشی است؛ برای انتشار واقعی در `siteConfig`، `package.json`، `index.html` و `manifest.webmanifest` جایگزین شود.
- **SPA fallback:** روی هاست باید همه مسیرهای ناشناخته (مانند `/services/...`، `/portfolio/...`، `/admin/...`) به `index.html` بازنویسی شوند.
- **فونت:** Vazirmatn از Google Fonts بارگیری می‌شود؛ برای اجرای کاملاً آفلاین یا مطابق شبکه هدف، فونت را به‌صورت محلی در پروژه قرار دهید.
- **محتوا:** نمونه‌کارها (دُرسا، آرنیکا، ویرا، راوا، NOVA و مهر) مفهومی هستند و سوابق واقعی مشتری محسوب نمی‌شوند. مقاله‌های مدیریتی بدون متن کامل با خلاصه یا متن جایگزین نمایش داده می‌شوند؛ ویرایشگر متن کامل مقاله در این نسخه وجود ندارد.
- **بک‌اند:** برای محیط واقعی، `NODE_ENV=production`، `SMS_PROVIDER` واقعی (کاوه‌نگار یا فراپیامک)، `EXPOSE_OTP_IN_DEV=false`، کلیدهای S3 و اطلاعات درگاه پرداخت را تنظیم کنید. درگاه‌ها گزینه sandbox دارند.

## محدودیت‌های نسخه فعلی

- پنل‌های خدمات، تعرفه، فرم‌ساز ویزارد، محتوا و نقش‌ها در `/admin` هنوز نمایشی هستند و CRUD آن‌ها روی API و کاتالوگ دیتابیس در فاز بعدی پیاده‌سازی می‌شود؛ مشتریان فقط بر اساس سفارش‌های ثبت‌شده دیده می‌شوند و صفحه مستقل مدیریت کاربران وجود ندارد.
- آپلود فایل از طریق لینک امضاشده روی S3/MinIO و دانلود با لینک موقت انجام می‌شود؛ برای اجرای محلی باید MinIO در دسترس باشد و CORS آن برای مبدأ فرانت‌اند تنظیم شود.
- قراردادها در پنل مشتری فقط در صورت وجود قرارداد نمایش داده می‌شوند و ایجاد/امضای آن‌ها پیاده‌سازی نشده است؛ امضای دیجیتال، PDF قرارداد و اعتبار حقوقی در فاز بعدی برنامه‌ریزی شده است.
- فاکتورهای ایجادشده پس از پرداخت، فاکتور داخلی ساده هستند و اعتبار مالیاتی یا اتصال به سامانه مؤدیان ندارند.
- دستیار هوشمند و اعلان‌ها در فرانت‌اند همچنان قاعده‌محور و محلی هستند؛ PDF گزارش‌ها و دستیار AI واقعی هنوز پیاده‌سازی نشده‌اند.
- اعداد و تعرفه‌های قیمت‌گذاری نمونه‌اند و تعرفه واقعی بازار یا پیشنهاد قطعی محسوب نمی‌شوند.
- PWA فقط پوسته استاتیک را کش می‌کند و همگام‌سازی پس‌زمینه، Push Notification یا ارسال فرم آفلاین ندارد. Service Worker فقط در build تولیدی ثبت می‌شود.
- تست واقعی با سرویس‌های خارجی (MinIO، زرین‌پال، آیدی‌پی، کاوه‌نگار و فراپیامک) در CI انجام نمی‌شود و providerها با تست‌های واحد و پیاده‌سازی‌های جعلی پوشش داده شده‌اند.

## ساختار پروژه

```text
apps/
  api/
    drizzle/                # مهاجرت‌های SQL و متادیتای Drizzle
    src/
      app.ts                # ساخت اپلیکیشن Fastify، پلاگین‌ها، خطاها و مستندات
      server.ts             # نقطه ورود سرور و خاموشی تدریجی
      config/env.ts         # اعتبارسنجی متغیرهای محیطی
      db/                   # schema، client، migrate و seed
      lib/                  # خطاها، رمزنگاری، کلیدهای Redis و ابزارهای HTTP
      providers/            # SMS، S3 و درگاه‌های پرداخت
      routes/               # مسیرهای API
      services/             # منطق کسب‌وکار
      test/                 # راه‌اندازی تست و helperها
  web/
    public/                 # Service Worker، manifest و آیکون‌ها
    src/
      App.tsx               # مسیریابی دستی بر اساس pathname، محافظت از مسیرهای حساب/مدیریت و تم
      main.tsx              # ریشه React، QueryClientProvider، AuthProvider، ErrorBoundary و ثبت Service Worker
      styles.css
      auth/                 # AuthProvider، AuthContext، useAuth و محافظ‌های RequireAuth/RequireAdmin
      components/           # اجزای مشترک، ویزارد، ابزارها و قواعد
      data/                 # محتوای سایت، آداپتور سفارش API و داده‌های نمایشی صفحات مدیریتی
      hooks/                # هوک‌های TanStack Query برای کاتالوگ، سفارش‌ها، پرداخت‌ها و برآوردها
      lib/                  # کلاینت API، نقطه‌های اتصال، QueryClient و منطق خالص سفارش‌ها
      pages/                # صفحات عمومی، ورود، پنل مشتری و پنل مدیریت
packages/
  shared/
    src/                    # pricing، constants، schemas و phone
```
