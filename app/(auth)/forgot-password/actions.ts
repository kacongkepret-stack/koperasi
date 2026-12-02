'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export async function forgotPasswordAction(formData: FormData) {
  const email = String(formData.get('email') || '').trim().toLowerCase()
  if (!email) {
    redirect('/forgot-password?error=' + encodeURIComponent('Masukkan alamat email Anda.'))
  }

  const supabase = await createClient()
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${appUrl}/setup-password`,
  })

  if (error) {
    redirect('/forgot-password?error=' + encodeURIComponent(error.message))
  }

  redirect('/forgot-password?sent=1')
}
