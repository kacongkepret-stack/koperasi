import Link from "next/link"
import { ArrowLeft, KeyRound, MailCheck } from "lucide-react"
import { resendOtpAction, verifyOtpAction } from "./actions"

export default async function VerifyOtpPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string; error?: string; sent?: string }>
}) {
  const params = await searchParams
  const email = params?.email || ""

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
      <div className="w-full max-w-md space-y-5">
        <Link
          href="/register"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 px-3 py-1.5 rounded-full shadow-xs"
        >
          <ArrowLeft size={14} /> Kembali
        </Link>

        <div className="bg-white border border-slate-200 rounded-2xl shadow-xl p-8 space-y-6">
          <div className="flex flex-col items-center text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center">
              <MailCheck size={24} />
            </div>
            <h1 className="text-xl font-black text-slate-900">Verifikasi Email Anda</h1>
            <p className="text-xs text-slate-500">
              Kami telah mengirimkan kode OTP ke <strong>{email || "email Anda"}</strong>.
            </p>
          </div>

          {params?.error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700 font-medium">
              {params.error}
            </div>
          )}

          {params?.sent && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-700 font-medium">
              Kode OTP baru berhasil dikirim ke email Anda.
            </div>
          )}

          <form action={verifyOtpAction} className="space-y-4">
            <input type="hidden" name="email" value={email} />
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                Kode OTP (6 - 8 Digit)
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  name="otp"
                  type="text"
                  required
                  inputMode="numeric"
                  placeholder="Masukkan kode OTP"
                  className="w-full pl-10 pr-3 py-2.5 text-sm font-bold tracking-widest border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 rounded-xl text-sm font-bold transition-colors"
            >
              Verifikasi & Lanjutkan Setup
            </button>
          </form>

          <form action={resendOtpAction} className="text-center pt-2 border-t border-slate-100">
            <input type="hidden" name="email" value={email} />
            <button
              type="submit"
              className="text-xs font-semibold text-emerald-600 hover:text-emerald-700"
            >
              Tidak menerima kode? Kirim Ulang OTP
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
