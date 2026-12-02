import { Resend } from 'resend'
import { escapeHtml, stripHeaderControlChars } from './security-utils'

export async function sendRegistrationOtpEmail(params: {
  toEmail: string
  recipientName: string
  companyName: string
  otpCode: string
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const apiKey = process.env.RESEND_API_KEY?.trim()
  if (!apiKey) {
    return { ok: false, error: 'RESEND_API_KEY tidak tersedia.' }
  }

  const fromEmail = process.env.RESEND_FROM_EMAIL?.trim() || 'KoperasiHub <onboarding@resend.dev>'
  const resend = new Resend(apiKey)

  const safeName = escapeHtml(params.recipientName)
  const safeCompany = escapeHtml(params.companyName)
  const safeOtp = escapeHtml(params.otpCode)
  const subject = stripHeaderControlChars(`[KoperasiHub] Kode Verifikasi OTP: ${params.otpCode}`)

  try {
    const { error } = await resend.emails.send({
      from: fromEmail,
      to: params.toEmail,
      subject,
      html: `
        <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;background:#f8fafc;border-radius:16px;border:1px solid #e2e8f0;">
          <h2 style="margin:0 0 8px;color:#0f172a;font-size:20px;">Verifikasi Akun KoperasiHub</h2>
          <p style="margin:0 0 16px;color:#475569;font-size:14px;">Halo <strong>${safeName}</strong>, terima kasih telah mendaftarkan <strong>${safeCompany}</strong>.</p>
          <div style="background:#ffffff;border:1px solid #cbd5e1;border-radius:12px;padding:20px;text-align:center;margin:20px 0;">
            <p style="margin:0 0 6px;font-size:11px;text-transform:uppercase;letter-spacing:1.5px;color:#64748b;">Kode OTP Verifikasi</p>
            <p style="margin:0;font-size:32px;font-weight:800;letter-spacing:6px;color:#059669;">${safeOtp}</p>
          </div>
          <p style="margin:0;color:#64748b;font-size:12px;">Masukkan kode di atas pada halaman verifikasi untuk mengaktifkan masa trial 14 hari gratis Anda.</p>
        </div>
      `,
    })

    if (error) {
      return { ok: false, error: error.message }
    }
    return { ok: true }
  } catch (err: unknown) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal mengirim email OTP',
    }
  }
}
