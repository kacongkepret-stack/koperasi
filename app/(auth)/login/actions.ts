'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'
import { consumeRateLimit, getClientIpFromHeaders } from '@/lib/security-utils'

export async function loginAction(formData: FormData) {
  const email = String(formData.get('email') || '').trim().toLowerCase()
  const password = String(formData.get('password') || '')

  if (!email || !password) {
    redirect('/login?error=' + encodeURIComponent('Email dan Kata Sandi wajib diisi.'))
  }

  const headerStore = await headers()
  const clientIp = getClientIpFromHeaders(headerStore)
  const emailRate = consumeRateLimit(`login:email:${email}`, 10, 15 * 60 * 1000)
  const ipRate =
    clientIp !== 'unknown'
      ? consumeRateLimit(`login:ip:${clientIp}`, 60, 5 * 60 * 1000)
      : { allowed: true, retryAfterSeconds: 0 }

  if (!emailRate.allowed || !ipRate.allowed) {
    const waitMins = Math.max(
      1,
      Math.ceil(Math.max(emailRate.retryAfterSeconds, ipRate.retryAfterSeconds) / 60)
    )
    redirect(
      '/login?error=' +
        encodeURIComponent(`Terlalu banyak percobaan login. Silakan coba lagi dalam ${waitMins} menit.`)
    )
  }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })

  if (error || !data.user) {
    redirect('/login?error=' + encodeURIComponent('Email atau Kata Sandi salah.'))
  }

  if (data.user.user_metadata?.needs_password_reset === true) {
    redirect('/setup-password')
  }

  const appMetaRole = data.user.app_metadata?.koperasi_role || data.user.app_metadata?.role

  const [dbUser, member] = await Promise.all([
    prisma.user.findFirst({
      where: { auth_id: data.user.id, deletedAt: null },
    }),
    prisma.member.findFirst({
      where: {
        deletedAt: null,
        status: 'Aktif',
        OR: [{ auth_id: data.user.id }, { email: { equals: email, mode: 'insensitive' } }],
      },
    }),
  ])

  if (!dbUser && !member && appMetaRole !== 'SUPER_ADMIN') {
    await supabase.auth.signOut()
    redirect(
      '/login?error=' +
        encodeURIComponent('Akses ditolak: Akun Anda belum terdaftar atau sudah dinonaktifkan.')
    )
  }

  if (member?.is_first_login) {
    redirect('/setup-password')
  }

  if (appMetaRole === 'SUPER_ADMIN') {
    redirect('/super-admin')
  }

  if (dbUser) {
    const propertyCount = await prisma.property.count({
      where: { tenant_id: dbUser.tenant_id, deletedAt: null },
    })
    if (propertyCount === 0 && ['OWNER', 'GM'].includes(dbUser.app_role)) {
      redirect('/onboarding')
    }
  }

  redirect('/dashboard')
}
