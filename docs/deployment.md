# راهنمای استقرار تولیدی

این سند استقرار نمونه پلتفرم آژانس دیجیتال را با Docker Compose پوشش می‌دهد: سرویس وب (Nginx + فایل‌های ساخته‌شده Vite)، API (Fastify)، PostgreSQL، Redis، MinIO و worker تولید اسناد. تمام سرویس‌ها در یک شبکه داخلی Compose اجرا می‌شوند و تنها سرویس `web` به بیرون پورت منتشر می‌کند.

> اتصال زنده به سامانه مؤدیان و مرجع صدور گواهی امضای الکترونیکی (CA) در این نسخه پیاده‌سازی نشده و فقط به‌صورت interface/adapter با پیاده‌سازی‌های Fake/Unconfigured و پرچم‌های `MOADIAN_ENABLED` و `SIGNATURE_AUTHORITY_ENABLED` وجود دارد. اعتبارنامه‌های واقعی درگاه پرداخت، S3، پیامک و دامنه نیز باید پیش از انتشار توسط شما تنظیم شود.

## پیش‌نیازها

- Docker Engine 24+ و Docker Compose v2
- دامنه و گواهی TLS (ترجیحاً با reverse proxy جلوی سرویس `web` یا TLS termination در Nginx)
- تنظیم DNS برای دامنه وب و در صورت استفاده از MinIO داخلی، دامنه S3 عمومی
- منابع کافی؛ حداقل حدود ۱ گیگابایت RAM آزاد برای Chromium و تولید PDF

## ساختار فایل‌های استقرار

- `apps/api/Dockerfile` — build چندمرحله‌ای API با Chromium، فونت‌های فارسی (`fonts-farsiweb` و `fonts-noto-core`) و tini؛ خروجی tsup شامل `server.js`، `migrate-cli.js` و `seed-cli.js`
- `apps/web/Dockerfile` — build فرانت‌اند با Vite و سرو آن با Nginx
- `apps/web/nginx.conf` — fallback مسیرهای SPA، پروکسی `/api/` و `/robots.txt` و `/sitemap.xml`، غیرفعال‌بودن بافر برای SSE، هدرهای امنیتی و CSP
- `docker-compose.prod.yml` — orchestration سرویس‌ها، healthcheckها و سرویس‌های migrate/seed
- `.env.production.example` — الگوی کامل متغیرهای محیطی
- `.dockerignore` — جلوگیری از ورود `node_modules`، فایل‌های env و خروجی‌های تست به image

## گام‌های استقرار

1. فایل محیطی را بسازید و همه مقدارهای نمونه را جایگزین کنید:

   ```bash
   cp .env.production.example .env.production
   ```

   نکات الزامی:
   - `DATABASE_URL` و `REDIS_URL` باید با `POSTGRES_*` و `REDIS_PASSWORD` همان فایل هم‌خوان باشند.
   - `S3_ACCESS_KEY` و `S3_SECRET_KEY` نباید مقادیر پیش‌فرض MinIO توسعه (`agency_minio` / `agency_minio_secret`) باشند؛ اعتبارسنجی محیط تولید API این را رد می‌کند.
   - `SMS_PROVIDER=mock` و `EXPOSE_OTP_IN_DEV=true` در محیط تولید مجاز نیستند. برای راه‌اندازی واقعی `SMS_PROVIDER=kavenegar` یا `farapayamak` و کلیدهای آن را وارد کنید.
   - `CORS_ORIGIN` نباید شامل `*` باشد.
   - `VITE_WEB_URL` و `PUBLIC_WEB_URL` دامنه عمومی HTTPS هستند و برای canonical/OG/sitemap استفاده می‌شوند. `VITE_API_BASE_URL` را خالی بگذارید تا فرانت‌اند از مسیر نسبی `/api/v1` روی همان دامنه استفاده کند.
   - `S3_PUBLIC_URL` نشانی HTTPS قابل دسترس از مرورگر برای لینک‌های امضاشده آپلود/دانلود است. اگر CSP مرورگر را محدود کرد، مبدأ S3 را به `connect-src` در `apps/web/nginx.conf` اضافه کنید.

2. استک را بسازید و اجرا کنید:

   ```bash
   docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build
   ```

   سرویس `migrate` پیش از اجرای API یک‌بار اجرا می‌شود و باید با کد ۰ تمام شود. API تا سبزشدن PostgreSQL و Redis و اتمام migrate و minio-init صبر می‌کند.

3. داده‌های اولیه (نقش‌ها، خدمات، تعرفه‌ها، پرسش‌های ویزارد، مقاله‌های پیش‌فرض و مدیر کل) را یک‌بار seed کنید:

   ```bash
   docker compose --env-file .env.production -f docker-compose.prod.yml --profile tools run --rm seed
   ```

   Seed idempotent است و اجرای دوباره آن داده‌های موجود را حذف نمی‌کند. اگر `SEED_ADMIN_PHONE` تنظیم باشد، همان شماره به نقش `super-admin` ارتقا می‌یابد. پس از اولین ورود مدیر، کد یک‌بارمصرف را از پیامک واقعی دریافت می‌کنید.

4. وضعیت سرویس‌ها را بررسی کنید:

   ```bash
   docker compose --env-file .env.production -f docker-compose.prod.yml ps
   curl -fsS https://agency.example/api/v1/health
   ```

   نقاط بررسی سلامت:
   - `GET /api/v1/health/live` — زنده‌بودن فرایند API
   - `GET /api/v1/health/ready` — آمادگی API و اتصال PostgreSQL و Redis (در صورت خرابی یکی از وابستگی‌ها پاسخ 503)
   - `GET /api/v1/health` — جزئیات تأخیر بررسی دیتابیس و Redis

   در محیط توسعه محلی این مسیرها بدون پیشوند هم روی خود API (پورت 4000) در دسترس‌اند: `/health`، `/health/live`، `/health/ready`.

## معماری درخواست‌ها و SSE

- مرورگر همه درخواست‌های API را به `/api/v1/...` روی همان دامنه می‌فرستد؛ Nginx آن‌ها را به `api:4000` پروکسی می‌کند.
- جریان‌های زنده اعلان‌ها (`/api/v1/notifications/stream`) و رویدادهای سفارش (`/api/v1/orders/:id/stream`) با Server-Sent Events و هدر `Authorization` کار می‌کنند (توکن در URL قرار نمی‌گیرد). Nginx با `proxy_buffering off` و `proxy_read_timeout 3600s` از flush فوری رویدادها و اتصال طولانی‌مدت پشتیبانی می‌کند و API هر ۲۰ ثانیه heartbeat می‌فرستد.
- در صورت غیرفعال‌بودن realtime (`REALTIME_ENABLED=false`) یا رسیدن به سقف اتصال هر کاربر (`SSE_MAX_CONNECTIONS_PER_USER`)، پاسخ 503/429 برگردانده می‌شود و فرانت‌اند به‌صورت خودکار به polling دوره‌ای سوئیچ می‌کند.
- رویدادها در Redis Pub/Sub روی یک کانال مشترک با پیشوند `REDIS_PREFIX` منتشر می‌شوند؛ fan-out بین چند replica API از همین مسیر انجام می‌شود. `seq` هر اعلان/رویداد صعودی است و با هدر `Last-Event-ID` یا پارامتر `lastEventId` بازپخش می‌شود.

## کارگر تولید اسناد (PDF)

- worker داخل همان فرایند API در `server.ts` اجرا می‌شود و صف پایدار `document_jobs` را با `FOR UPDATE SKIP LOCKED` پردازش می‌کند؛ تلاش مجدد با backoff نمایی انجام می‌شود (`DOCUMENT_JOB_MAX_ATTEMPTS`، `DOCUMENT_JOB_POLL_MS`، `DOCUMENT_JOB_BACKOFF_SECONDS`).
- image API شامل `/usr/bin/chromium` و فونت‌های فارسی است؛ `PDF_RENDERER=chromium` و `PDF_CHROMIUM_PATH=/usr/bin/chromium` در Dockerfile تنظیم شده‌اند. اگر Chromium در دسترس نباشد، رندر به `UnavailablePdfRenderer` برمی‌گردد، `pdf_status` مقدار `unavailable` می‌گیرد و سند به‌صورت HTML قابل چاپ از API قابل دریافت است.
- قراردادهای امضاشده هنگام تولید مجدد PDF تغییرناپذیرند و محتوای امضاشده بازنویسی نمی‌شود.

## Service Worker و کش

- `apps/web/public/sw.js` فقط پوسته استاتیک، فونت و دارایی‌های build را کش می‌کند. درخواست‌های `/api/`، درخواست‌های دارای هدر `Authorization`، درخواست‌های غیر GET و جریان‌های SSE هرگز کش نمی‌شوند و مستقیماً از شبکه عبور می‌کنند.
- `sw.js` با `Cache-Control: no-cache` سرو می‌شود تا نسخه جدید سریع فعال شود. نسخه کش در هر انتشار تغییر می‌کند (`digital-agency-demo-v4`).

## امنیت و CSP

- API با `@fastify/helmet` هدرهای امنیتی و CSP سخت‌گیرانه برای پاسخ‌های API ارسال می‌کند و `TRUST_PROXY=true` را فقط پشت reverse proxy معتبر فعال کنید.
- Nginx هدرهای `X-Content-Type-Options`، `X-Frame-Options`، `Referrer-Policy`، `Permissions-Policy` و CSP را برای فایل‌های استاتیک و SPA تنظیم می‌کند.
- فونت Vazirmatn به‌صورت self-host از `/fonts/Vazirmatn-wght.woff2` بارگذاری می‌شود و اسکریپت اولیه تم از `/theme-init.js` می‌آید؛ به همین دلیل CSP می‌تواند `script-src 'self'` بدون inline script باشد (استایل‌های inline React با `'unsafe-inline'` مجاز شده‌اند).
- محدودیت نرخ مسیرها (OTP، امضای قرارداد، presign آپلود، دستیار، استعلام عمومی قرارداد، درخواست بازپرداخت و سقف اتصال SSE) از طریق Redis اعمال می‌شود.
- عملیات مدیریتی موفق (از جمله تأیید/رد بازپرداخت، تغییر وضعیت سفارش، فاکتور و قرارداد) در `audit_logs` ثبت می‌شود. گزارش ممیزی از `/admin/audit-logs` با مجوز `settings` در دسترس است.
- لاگ‌های Pino فیلدهای حساس (توکن‌ها، کد OTP، کلیدها و هدر Authorization) را redact می‌کنند و هر درخواست دارای `request-id` است.
- خروجی‌های CSV گزارش‌ها با UTF-8 BOM، escape صحیح و محافظت در برابر تزریق فرمول تولید می‌شوند.

## پشتیبان‌گیری و نگهداری

- داده‌های پایدار در volumeهای `agency-prod-postgres`، `agency-prod-redis` و `agency-prod-minio` قرار دارند. حداقل از PostgreSQL و MinIO پشتیبان دوره‌ای بگیرید:

  ```bash
  docker compose --env-file .env.production -f docker-compose.prod.yml exec -T postgres \
    pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc > backup-$(date +%F).dump
  ```

- Redis برای OTP، نشست، محدودیت نرخ و Pub/Sub استفاده می‌شود؛ AOF فعال است اما بازیابی کامل آن برای صحت داده‌های اصلی لازم نیست.
- برای به‌روزرسانی نسخه: کد جدید را بگیرید، `docker compose ... up -d --build` را اجرا کنید؛ سرویس migrate مهاجرت‌های جدید را اعمال می‌کند. پیش از ارتقای اسکیما پشتیبان بگیرید.
- اگر چند replica API اجرا می‌کنید، سرویس `migrate` را فقط یک‌بار اجرا کنید، سقف اتصال SSE هر کاربر را متناسب تنظیم کنید و Redis باید مشترک باشد.

## عیب‌یابی

- **پاسخ 502 از Nginx:** سلامت `api` را با `docker compose logs api` و `curl http://127.0.0.1:4000/health/ready` داخل کانتینر بررسی کنید؛ اغلب مشکل اتصال PostgreSQL/Redis یا شکست migrate است.
- **رویدادهای زنده نمی‌رسند:** `REALTIME_ENABLED`، هدرهای پروکسی (بافر خاموش) و لاگ‌های Redis را بررسی کنید. فرانت‌اند در صورت خطای دائمی SSE به polling برمی‌گردد.
- **PDF تولید نمی‌شود:** وضعیت `pdf_status` و `document_jobs` را بررسی کنید؛ از اجرای Chromium در کانتینر (`docker compose exec api /usr/bin/chromium --version`) و نصب فونت‌های فارسی مطمئن شوید.
- **آپلود فایل ناموفق:** دسترسی مرورگر به `S3_PUBLIC_URL`، CORS سطل S3 و CSP (`connect-src`) را بررسی کنید.
- **رد شدن پیکربندی در شروع API:** پیام `Invalid environment configuration` فهرست متغیرهای نامعتبر را نشان می‌دهد؛ این رفتار در محیط تولید عمدی است.
