import Link from "next/link"
import { ArrowLeft, Mail } from "lucide-react"
import { forgotPasswordAction } from "./actions"

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; sent?: string }>
}) {
  const params = await searchParams

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
      <div className="w-full max-w-md space-y-5">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 px-3 py-1.5 rounded-full shadow-xs"
        >
          <ArrowLeft size={14} /> Kembali ke Login
        </Link>

        <div className="bg-white border border-slate-200 rounded-2xl shadow-xl p-8 space-y-6">
          <div className="space-y-1.5">
            <h1 className="text-xl font-black text-slate-900">Reset Kata Sandi</h1>
            <p className="text-xs text-slate-500">
              Masukkan email terdaftar untuk menerima tautan pemulihan kata sandi.
            </p>
          </div>

          {params?.error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700 font-medium">
              {params.error}
            </div>
          )}

          {params?.sent && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-700 font-medium">
              Tautan reset password telah dikirim jika email terdaftar di sistem.
            </div>
          )}

          <form action={forgotPasswordAction} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                Email Terdaftar
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  name="email"
                  type="email"
                  required
                  placeholder="nama@perusahaan.com"
                  className="w-full pl-10 pr-3 py-2.5 text-sm border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-slate-900 hover:bg-slate-800 text-white py-2.5 rounded-xl text-sm font-bold transition-colors"
            >
              Kirim Tautan Reset
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
