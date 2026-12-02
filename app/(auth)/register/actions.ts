'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { prisma } from '@/lib/prisma'
import { consumeRateLimit, getClientIpFromHeaders, isConfiguredSecret, validateStrongPassword } from '@/lib/security-utils'
import { sendRegistrationOtpEmail } from '@/lib/auth-email'

export async function registerOwnerAction(formData: FormData) {
  const companyName = String(formData.get('companyName') || '').trim()
  const ownerName = String(formData.get('ownerName') || '').trim()
  const email = String(formData.get('email') || '').trim().toLowerCase()
  const password = String(formData.get('password') || '')
  const repeatPassword = String(formData.get('repeatPassword') || '')

  if (!companyName || !ownerName || !email || !password || !repeatPassword) {
    redirect('/register?error=' + encodeURIComponent('Semua field wajib diisi.'))
  }

  if (password !== repeatPassword) {
    redirect('/register?error=' + encodeURIComponent('Password dan Ulangi Password tidak cocok.'))
  }

  const pwdCheck = validateStrongPassword(password)
  if (!pwdCheck.ok) {
    redirect('/register?error=' + encodeURIComponent(pwdCheck.error))
  }

  const headerStore = await headers()
  const clientIp = getClientIpFromHeaders(headerStore)
  const emailRate = consumeRateLimit(`register:email:${email}`, 5, 15 * 60 * 1000)
  const ipRate =
    clientIp !== 'unknown'
      ? consumeRateLimit(`register:ip:${clientIp}`, 5, 15 * 60 * 1000)
      : { allowed: true, retryAfterSeconds: 0 }

  if (!emailRate.allowed || !ipRate.allowed) {
    const waitMins = Math.max(
      1,
      Math.ceil(Math.max(emailRate.retryAfterSeconds, ipRate.retryAfterSeconds) / 60)
    )
    redirect(
      '/register?error=' +
        encodeURIComponent(`Terlalu banyak percobaan pendaftaran. Silakan tunggu ${waitMins} menit.`)
    )
  }

  const existingUser = await prisma.user.findFirst({
    where: { email: { equals: email, mode: 'insensitive' } },
    select: { id: true },
  })
  if (existingUser) {
    redirect('/register?error=' + encodeURIComponent('Email sudah terdaftar. Silakan Login atau gunakan email lain.'))
  }

  const originProto = headerStore.get('x-forwarded-proto') || 'http'
  const originHost = headerStore.get('x-forwarded-host') || headerStore.get('host')
  const runtimeOrigin =
    process.env.NEXT_PUBLIC_APP_URL && !process.env.NEXT_PUBLIC_APP_URL.includes('localhost')
      ? process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, '')
      : originHost
      ? `${originProto}://${originHost}`
      : 'http://localhost:3000'

  const hasServiceRole = isConfiguredSecret(process.env.SUPABASE_SERVICE_ROLE_KEY)
  const hasResend = isConfiguredSecret(process.env.RESEND_API_KEY) && hasServiceRole

  let authUserId = ''
  let generatedOtp: string | null = null
  let autoConfirmed = false

  if (hasResend) {
    const { data: linkData, error: linkError } = await supabaseAdmin.auth.admin.generateLink({
      type: 'signup',
      email,
      password,
      options: {
        data: { full_name: ownerName, role: 'OWNER' },
      },
    })
    if (linkError || !linkData?.user) {
      redirect('/register?error=' + encodeURIComponent(linkError?.message || 'Gagal mendaftar akun.'))
    }
    authUserId = linkData.user.id
    generatedOtp = linkData.properties?.email_otp || null
    if (!generatedOtp) {
      await supabaseAdmin.auth.admin.deleteUser(authUserId).catch(() => {})
      redirect('/register?error=' + encodeURIComponent('Gagal membuat kode verifikasi OTP.'))
    }
  } else if (hasServiceRole) {
    // OTP/Resend belum diaktifkan: buat user langsung terkonfirmasi via Admin API agar bisa langsung onboarding
    const { data: adminUserData, error: adminCreateErr } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: ownerName, role: 'OWNER' },
    })
    if (adminCreateErr || !adminUserData?.user) {
      redirect('/register?error=' + encodeURIComponent(adminCreateErr?.message || 'Gagal mendaftar akun.'))
    }
    authUserId = adminUserData.user.id
    autoConfirmed = true
  } else {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${runtimeOrigin}/auth/callback?next=/onboarding`,
        data: { full_name: ownerName, role: 'OWNER' },
      },
    })
    if (error || !data.user) {
      redirect('/register?error=' + encodeURIComponent(error?.message || 'Gagal mendaftar akun.'))
    }
    if (Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      redirect('/register?error=' + encodeURIComponent('Email sudah terdaftar di sistem.'))
    }
    authUserId = data.user.id
  }

  let errorMessage: string | null = null

  try {
    await prisma.$transaction(async (tx) => {
      const trialEndsAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)

      const newTenant = await tx.tenant.create({
        data: {
          name: companyName,
          status: 'ACTIVE',
          subscription_plan: 'PRO',
          subscription_ends_at: trialEndsAt,
        },
      })

      await tx.user.create({
        data: {
          auth_id: authUserId,
          tenant_id: newTenant.id,
          email,
          name: ownerName,
          app_role: 'OWNER',
        },
      })

      if (hasServiceRole) {
        await supabaseAdmin.auth.admin.updateUserById(authUserId, {
          app_metadata: {
            koperasi_role: 'OWNER',
            tenant_id: newTenant.id,
          },
        })
      }

      if (generatedOtp) {
        const emailResult = await sendRegistrationOtpEmail({
          toEmail: email,
          recipientName: ownerName,
          companyName,
          otpCode: generatedOtp,
        })
        if (!emailResult.ok) {
          throw new Error(emailResult.error)
        }
      }
    })
  } catch (dbErr) {
    console.error('[Register Error]:', dbErr)
    if (hasServiceRole) {
      await supabaseAdmin.auth.admin.deleteUser(authUserId).catch(() => {})
    }
    errorMessage = 'Gagal menyiapkan profil organisasi. Pastikan konfigurasi database & email valid.'
  }

  if (errorMessage) {
    redirect('/register?error=' + encodeURIComponent(errorMessage))
  }

  if (autoConfirmed) {
    const supabase = await createClient()
    await supabase.auth.signInWithPassword({ email, password })
    redirect('/onboarding')
  }

  // If Supabase auto-confirmed user session (e.g. email confirmation disabled in dev), go straight to onboarding
  const supabase = await createClient()
  const { data: sessionCheck } = await supabase.auth.getUser()
  if (sessionCheck.user) {
    redirect('/onboarding')
  }

  redirect('/verify-otp?email=' + encodeURIComponent(email) + `&mode=${hasResend ? 'otp' : 'link'}`)
}
