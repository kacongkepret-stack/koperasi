'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { prisma } from '@/lib/prisma'
import { decodeAndValidateBase64Upload } from '@/lib/security-utils'

export async function submitOnboardingAction(formData: FormData) {
  const supabase = await createClient()
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || !user) {
    redirect('/login?error=' + encodeURIComponent('Sesi Anda berakhir. Silakan login kembali.'))
  }

  const propertyName = String(formData.get('propertyName') || '').trim()
  const code = String(formData.get('code') || '').trim()
  const address = String(formData.get('address') || '').trim()
  const phone = String(formData.get('phone') || '').trim()
  const simpananWajib = Number(formData.get('simpananWajib') || 100000)
  const bungaPinjaman = Number(formData.get('bungaPinjaman') || 1.0)
  const rawLogo = String(formData.get('logoBase64') || '').trim()

  if (!propertyName) {
    redirect('/onboarding?error=' + encodeURIComponent('Nama Properti / Koperasi wajib diisi.'))
  }

  let validatedLogo: string | null = null
  if (rawLogo) {
    const check = decodeAndValidateBase64Upload(rawLogo, ['png', 'jpg', 'webp'])
    if (!check.ok) {
      redirect('/onboarding?error=' + encodeURIComponent(check.error))
    }
    validatedLogo = rawLogo
  }

  const created = await prisma.$transaction(async (tx) => {
    let tenant = await tx.tenant.findFirst({
      where: {
        users: { some: { auth_id: user.id, deletedAt: null } },
        deletedAt: null,
      },
    })

    if (!tenant) {
      const trialEndsAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)
      tenant = await tx.tenant.create({
        data: {
          name: `${propertyName} Group`,
          status: 'ACTIVE',
          subscription_plan: 'PRO',
          subscription_ends_at: trialEndsAt,
        },
      })
    }

    let dbUser = await tx.user.findUnique({ where: { auth_id: user.id } })
    if (!dbUser) {
      dbUser = await tx.user.create({
        data: {
          tenant_id: tenant.id,
          auth_id: user.id,
          email: user.email || '',
          name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'Owner',
          app_role: 'OWNER',
        },
      })
    }

    const property = await tx.property.create({
      data: {
        tenant_id: tenant.id,
        name: propertyName,
        code: code || null,
        address: address || null,
        phone: phone || null,
        logo_url: validatedLogo,
        simpanan_wajib_bulanan: simpananWajib,
        bunga_pinjaman: bungaPinjaman,
      },
    })

    return { tenantId: tenant.id, propertyId: property.id }
  })

  if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    await supabaseAdmin.auth.admin
      .updateUserById(user.id, {
        app_metadata: {
          koperasi_role: 'OWNER',
          tenant_id: created.tenantId,
        },
      })
      .catch(() => {})
  }

  const cookieStore = await cookies()
  cookieStore.set('active_property_id', created.propertyId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 30 * 24 * 60 * 60,
    path: '/',
  })

  redirect('/dashboard')
}
