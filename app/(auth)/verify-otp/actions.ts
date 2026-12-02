'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { prisma } from '@/lib/prisma'
import { consumeRateLimit, getClientIpFromHeaders, isConfiguredSecret } from '@/lib/security-utils'
import { sendRegistrationOtpEmail } from '@/lib/auth-email'

export async function verifyOtpAction(formData: FormData) {
  const email = String(formData.get('email') || '').trim().toLowerCase()
  const otp = String(formData.get('otp') || '').trim()

  if (!email || !otp || !/^\d{6,8}$/.test(otp)) {
    redirect('/verify-otp?email=' + encodeURIComponent(email) + '&error=' + encodeURIComponent('Kode OTP harus berupa 6-8 digit angka.'))
  }

  const headerStore = await headers()
  const clientIp = getClientIpFromHeaders(headerStore)
  const emailRate = consumeRateLimit(`verify-otp:email:${email}`, 10, 15 * 60 * 1000)
  const ipRate =
    clientIp !== 'unknown'
      ? consumeRateLimit(`verify-otp:ip:${clientIp}`, 30, 15 * 60 * 1000)
      : { allowed: true, retryAfterSeconds: 0 }

  if (!emailRate.allowed || !ipRate.allowed) {
    redirect('/verify-otp?email=' + encodeURIComponent(email) + '&error=' + encodeURIComponent('Terlalu banyak percobaan OTP. Silakan tunggu beberapa menit.'))
  }

  const supabase = await createClient()
  let res = await supabase.auth.verifyOtp({ email, token: otp, type: 'signup' })
  if (res.error) {
    res = await supabase.auth.verifyOtp({ email, token: otp, type: 'magiclink' })
  }

  if (res.error) {
    redirect('/verify-otp?email=' + encodeURIComponent(email) + '&error=' + encodeURIComponent('Kode OTP salah atau sudah kedaluwarsa.'))
  }

  redirect('/onboarding')
}

export async function resendOtpAction(formData: FormData) {
  const email = String(formData.get('email') || '').trim().toLowerCase()
  if (!email) {
    redirect('/verify-otp?error=' + encodeURIComponent('Email tidak valid.'))
  }

  const headerStore = await headers()
  const clientIp = getClientIpFromHeaders(headerStore)
  const rate = consumeRateLimit(`resend-otp:${email}:${clientIp}`, 3, 5 * 60 * 1000)
  if (!rate.allowed) {
    redirect('/verify-otp?email=' + encodeURIComponent(email) + '&error=' + encodeURIComponent('Tunggu sebentar sebelum meminta kode OTP baru.'))
  }

  const mode = String(formData.get('mode') || 'otp')
  const proto = headerStore.get('x-forwarded-proto') || 'http'
  const host = headerStore.get('x-forwarded-host') || headerStore.get('host')
  const runtimeOrigin =
    process.env.NEXT_PUBLIC_APP_URL && !process.env.NEXT_PUBLIC_APP_URL.includes('localhost')
      ? process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, '')
      : host
      ? `${proto}://${host}`
      : 'http://localhost:3000'

  if (isConfiguredSecret(process.env.RESEND_API_KEY) && isConfiguredSecret(process.env.SUPABASE_SERVICE_ROLE_KEY)) {
    const dbUser = await prisma.user.findUnique({
      where: { email },
      include: { tenant: { select: { name: true } } },
    })
    if (dbUser) {
      const { data: linkData } = await supabaseAdmin.auth.admin.generateLink({
        type: 'magiclink',
        email,
      })
      const otpCode = linkData?.properties?.email_otp
      if (otpCode) {
        await sendRegistrationOtpEmail({
          toEmail: email,
          recipientName: dbUser.name,
          companyName: dbUser.tenant.name,
          otpCode,
        })
      }
    }
  } else {
    const supabase = await createClient()
    await supabase.auth.resend({
      type: 'signup',
      email,
      options: {
        emailRedirectTo: `${runtimeOrigin}/auth/callback?next=/onboarding`,
      },
    })
  }

  redirect('/verify-otp?email=' + encodeURIComponent(email) + `&mode=${mode}&sent=1`)
}
