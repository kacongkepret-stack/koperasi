'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'
import { getUserContext } from '@/lib/tenant'
import { validateStrongPassword } from '@/lib/security-utils'

export async function setupPasswordAction(formData: FormData) {
  const password = String(formData.get('password') || '')
  const confirmPassword = String(formData.get('confirmPassword') || '')

  if (!password || !confirmPassword) {
    redirect('/setup-password?error=' + encodeURIComponent('Password tidak boleh kosong.'))
  }
  if (password !== confirmPassword) {
    redirect('/setup-password?error=' + encodeURIComponent('Konfirmasi password tidak cocok.'))
  }

  const check = validateStrongPassword(password)
  if (!check.ok) {
    redirect('/setup-password?error=' + encodeURIComponent(check.error))
  }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.updateUser({
    password,
    data: { needs_password_reset: false },
  })

  if (error || !data.user) {
    redirect('/setup-password?error=' + encodeURIComponent(error?.message || 'Gagal memperbarui password.'))
  }

  const { member, dbUser } = await getUserContext()
  if (member) {
    await prisma.member.update({
      where: { id: member.id },
      data: {
        is_first_login: false,
        ...(member.auth_id ? {} : { auth_id: data.user.id }),
      },
    })
    redirect('/dashboard')
  }

  if (dbUser) {
    redirect('/dashboard')
  }

  redirect('/onboarding')
}
