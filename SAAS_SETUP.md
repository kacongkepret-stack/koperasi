# KoperasiHub — Panduan Setup Multi-Property SaaS

Aplikasi ini telah di-upgrade menjadi platform **SaaS Multi-Tenant & Multi-Property** menggunakan **Next.js 16**, **Prisma ORM**, **Supabase Auth SSR**, **Resend (OTP Email)**, dan **Midtrans Snap Billing**.

## 1. Lengkapi Environment Variables (`.env.local` / `.env`)

Salin contoh dari `.env.example` dan isi kunci berikut di `.env.local` (dan `.env` untuk Prisma CLI):

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL="https://xxx.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="eyJ..."
SUPABASE_SERVICE_ROLE_KEY="eyJ..."

# PostgreSQL (Prisma)
DATABASE_URL="postgresql://postgres.xxx:password@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres.xxx:password@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres"

# Opsional: Email OTP Branded via Resend
RESEND_API_KEY="re_..."
RESEND_FROM_EMAIL="KoperasiHub <no-reply@domainanda.com>"

# Opsional: Billing Otomatis Midtrans
MIDTRANS_SERVER_KEY="SB-Mid-server-..."
NEXT_PUBLIC_MIDTRANS_CLIENT_KEY="SB-Mid-client-..."
MIDTRANS_IS_PRODUCTION="false"

NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

## 2. Sinkronisasi Skema Database ke Supabase PostgreSQL

Jalankan perintah berikut setelah `DATABASE_URL` dan `DIRECT_URL` terisi:

```bash
npx prisma db push
```

*(Untuk perubahan skema lanjutan di masa depan, gunakan `npx prisma migrate dev --name nama_migrasi`.)*

## 3. Membuat Akun Super Admin SaaS (Opsional)

Untuk mengakses `/super-admin`, set `app_metadata` user di Supabase Dashboard (Authentication → Users → Metadata) atau via script:

```json
{
  "koperasi_role": "SUPER_ADMIN"
}
```

## 4. Webhook Midtrans

Arahkan **Notification URL** di Dashboard Midtrans ke:
`https://domain-anda.com/api/webhooks/midtrans`
