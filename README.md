# رَصْد | RASD

منصة ذكية متكاملة للتنبؤ بتسرب العملاء (Customer Churn Prediction) مع دعم التحليل التنبؤي، تفسير أسباب التسرب، وتوليد عروض استبقاء موجهة لكل عميل مع إرسال تلقائي للإشعارات عبر البريد الإلكتروني والواتساب بنقرة واحدة.

---

## 📁 هيكل المشروع (Project Architecture)

```
project/
├── ai/                         # الذكاء الاصطناعي ونموذج التعلم الآلي
│   ├── core/
│   ├── core/                   # التنبؤ وقراءة البيانات وتوليد العروض
│   └── model/                  # النموذج ومقاييسه
├── ai_service/                 # خدمة Python خاصة لاستدلال النموذج
│   ├── app.py
│   └── Dockerfile
├── laravel-backend/            # Laravel API والتخزين والإشعارات
│   ├── routes/api.php
│   └── database/migrations/
├── frontend/                   # الواجهة الأمامية الحديثة (React + Vite + Tailwind CSS)
│   ├── src/                    # المكونات والصفحات وإدارة الحالة
│   ├── package.json            # الاعتماديات ومكتبات الواجهة
│   └── vite.config.ts
├── data/                       # ملفات البيانات
│   └── sample_upload.csv       # نموذج تجريبي جاهز للرفع والتحليل
```

---

## 🚀 طريقة التشغيل (Quick Start)

### 1. تشغيل خدمة الذكاء الاصطناعي

من جذر المشروع، أنشئ الصورة وشغّل الخدمة مع رمز سري مشترك بين الخدمتين:

```powershell
docker build -f ai_service/Dockerfile -t rasd-ai .
docker run --rm -p 8001:8000 -e AI_SERVICE_TOKEN=<secret> rasd-ai
```

### 2. تشغيل Laravel API

أنشئ `laravel-backend/.env` من `.env.example`، أعدّ قاعدة بيانات MySQL، واضبط `AI_SERVICE_URL=http://127.0.0.1:8001` و`AI_SERVICE_TOKEN` ثم:

```powershell
cd laravel-backend
composer install
php artisan key:generate
php artisan migrate
php artisan serve --port=8000
```

### 3. تشغيل الواجهة الأمامية

```powershell
cd frontend
npm install
npm run build
npm run dev
```

للتطوير، عيّن `VITE_API_URL=http://127.0.0.1:8000` في `frontend/.env`. الواجهة: `http://localhost:5173`.

تفاصيل إعداد الاستضافة وعقد الـAPI موجودة في [laravel-backend/README.md](./laravel-backend/README.md). خدمة Python تحتاج مضيفاً منفصلاً يدعم تشغيل خدمة دائمة؛ لا تفترض أن استضافة PHP المشتركة تشغّلها.

---

## ⚡ الميزات الرئيسية

1. **تحليل تنبؤي فوري:** رفع ملفات CSV أو Excel وتوقع احتمال مغادرة كل عميل مع إظهار النسبة المئوية لدرجة الخطر.
2. **تفسير القرارات (Explainable AI):** توضيح الأسباب الحقيقية وراء تصنيف كل عميل كمعرض للتسرب.
3. **عروض استبقاء ذكية ومخصصة:** اقتراح تلقائي للعرض الأنسب لكل عميل بناءً على أسباب رغبته في المغادرة.
4. **إشعارات آمنة افتراضياً:** الإرسال التجريبي هو الوضع الافتراضي؛ الإرسال الحقيقي يتطلب إعداد مزوّد الرسائل، ويتطلب الإرسال التلقائي بعد التحليل تفعيل `AUTO_NOTIFY_ENABLED`.
5. **إرسال واتساب بنقرة واحدة (1-Click WhatsApp):** زر مخصص في جدول العملاء لفتح محادثة واتساب مع العميل مباشرةً بالرسالة المجهزة مسبقاً وبالمجان.

---

## 🧪 تشغيل الاختبارات (Tests)

اختبارات Laravel:

```powershell
cd laravel-backend
php artisan test
```

اختبارات خدمة الذكاء الاصطناعي:

```bash
python -m pytest ai_service/tests -q
```
