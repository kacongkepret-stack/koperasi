import Link from "next/link"
import { ArrowLeft, ArrowRight, Lock, Mail } from "lucide-react"
import { loginAction } from "./actions"

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string }>
}) {
  const params = await searchParams

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50 relative overflow-hidden">
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-emerald-400/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-teal-400/15 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md space-y-5 relative z-10">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 px-3 py-1.5 rounded-full shadow-xs"
          >
            <ArrowLeft size={14} /> Kembali ke Beranda
          </Link>
          <Link href="/register" className="text-xs font-bold text-emerald-700 hover:text-emerald-800">
            Daftar Akun Baru →
          </Link>
        </div>

        <div className="bg-white/95 backdrop-blur-md border border-slate-200/80 rounded-2xl shadow-xl shadow-slate-200/60 p-8 space-y-6">
          <div className="flex flex-col items-center text-center space-y-2">
            <img src="/Logo.png" alt="KoperasiHub" className="h-12 w-12 object-contain" />
            <h1 className="text-xl font-black text-slate-900 tracking-tight">
              Masuk ke KoperasiHub
            </h1>
            <p className="text-xs text-slate-500">
              Gunakan email & kata sandi akun Owner, Pengurus, atau Anggota Anda.
            </p>
          </div>

          {params?.error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 text-xs font-medium text-rose-700">
              {params.error}
            </div>
          )}

          {params?.message && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs font-medium text-emerald-700">
              {params.message}
            </div>
          )}

          <form action={loginAction} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  name="email"
                  type="email"
                  required
                  placeholder="owner@hotelanda.com"
                  className="w-full pl-10 pr-3 py-2.5 text-sm border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                  Kata Sandi
                </label>
                <Link
                  href="/forgot-password"
                  className="text-[11px] font-semibold text-emerald-600 hover:text-emerald-700"
                >
                  Lupa Password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  name="password"
                  type="password"
                  required
                  placeholder="••••••••"
                  className="w-full pl-10 pr-3 py-2.5 text-sm border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-slate-900 hover:bg-slate-800 text-white py-2.5 rounded-xl text-sm font-bold shadow-md transition-all flex items-center justify-center gap-2"
            >
              Masuk ke Dashboard <ArrowRight size={15} />
            </button>
          </form>

          <div className="pt-4 border-t border-slate-100 text-center text-xs text-slate-500">
            Belum punya akun koperasi?{" "}
            <Link href="/register" className="font-bold text-emerald-600 hover:text-emerald-700">
              Daftar Gratis 14 Hari
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
