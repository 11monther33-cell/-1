# 🤖 Telegram AI Support Bot - Backend

Backend API لمنصة بوتات الدعم الفني بالذكاء الاصطناعي.

## 📋 المتطلبات

- Node.js v18 أو أحدث
- npm أو yarn
- حساب Supabase
- حساب OpenRouter
- حساب Telegram Bot

## 🚀 التثبيت

1. تثبيت التبعيات:
```bash
npm install
```

2. إعداد ملف `.env`:
```bash
cp .env.example .env
```

3. ملء المتغيرات البيئية في `.env`:
- `SUPABASE_URL` - رابط مشروع Supabase
- `SUPABASE_ANON_KEY` - مفتاح Supabase العام
- `SUPABASE_SERVICE_KEY` - مفتاح Supabase الخاص
- `OPENROUTER_API_KEY` - مفتاح OpenRouter API
- `WEBHOOK_BASE_URL` - رابط الـ Webhook (في الإنتاج)
- `FRONTEND_URL` - رابط Frontend

4. إعداد قاعدة البيانات:
- افتح Supabase Dashboard
- اذهب إلى SQL Editor
- انسخ والصق محتوى `database/schema.sql`
- اضغط Run

## 🏃 التشغيل

### التطوير:
```bash
npm run dev
```

### الإنتاج:
```bash
npm start
```

الخادم سيعمل على `http://localhost:3000`

## 📡 API Endpoints

### Authentication
- `GET /api/auth/me` - الحصول على بيانات المستخدم الحالي

### Bots
- `GET /api/bots` - الحصول على جميع البوتات
- `GET /api/bots/:id` - الحصول على بوت محدد
- `POST /api/bots` - إنشاء بوت جديد
- `PUT /api/bots/:id` - تحديث البوت
- `DELETE /api/bots/:id` - حذف البوت

### Prompts
- `GET /api/bots/:botId/prompts` - الحصول على البرومبتات
- `POST /api/bots/:botId/prompts` - إنشاء برومبت جديد
- `PUT /api/prompts/:id` - تحديث البرومبت
- `DELETE /api/prompts/:id` - حذف البرومبت

### Conversations
- `GET /api/bots/:botId/conversations` - الحصول على المحادثات
- `GET /api/conversations/:id` - الحصول على محادثة محددة
- `POST /api/conversations/:id/archive` - أرشفة المحادثة

### Webhook
- `POST /api/webhook/:botToken` - Webhook endpoint للتليجرام

## 🔒 الأمان

- جميع الـ endpoints (عدا webhook) تتطلب مصادقة
- استخدام Bearer Token في Authorization header
- Rate limiting مفعّل
- Row Level Security (RLS) في Supabase

## 📝 الملاحظات

- تأكد من تحديث `WEBHOOK_BASE_URL` في الإنتاج
- استخدم `service_role` key فقط في Backend
- لا تشارك `SUPABASE_SERVICE_KEY` مع أحد

