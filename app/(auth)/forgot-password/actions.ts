'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export async function forgotPasswordAction(formData: FormData) {
  const email = String(formData.get('email') || '').trim().toLowerCase()
  if (!email) {
    redirect('/forgot-password?error=' + encodeURIComponent('Masukkan alamat email Anda.'))
  }

  const headerStore = await headers()
  const proto = headerStore.get('x-forwarded-proto') || 'http'
  const host = headerStore.get('x-forwarded-host') || headerStore.get('host')
  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL && !process.env.NEXT_PUBLIC_APP_URL.includes('localhost')
      ? process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, '')
      : host
      ? `${proto}://${host}`
      : 'http://localhost:3000'

  const supabase = await createClient()
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${appUrl}/auth/callback?next=/setup-password`,
  })

  if (error) {
    redirect('/forgot-password?error=' + encodeURIComponent(error.message))
  }

  redirect('/forgot-password?sent=1')
}
