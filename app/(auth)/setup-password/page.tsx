import { ShieldCheck } from "lucide-react"
import { setupPasswordAction } from "./actions"

export default async function SetupPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const params = await searchParams

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-xl p-8 space-y-6">
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center">
            <ShieldCheck size={24} />
          </div>
          <h1 className="text-xl font-black text-slate-900">Buat Kata Sandi Baru</h1>
          <p className="text-xs text-slate-500">
            Demi keamanan akun koperasi Anda, silakan atur kata sandi pribadi sebelum masuk ke dashboard.
          </p>
        </div>

        {params?.error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700 font-medium">
            {params.error}
          </div>
        )}

        <form action={setupPasswordAction} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
              Kata Sandi Baru
            </label>
            <input
              name="password"
              type="password"
              required
              minLength={8}
              placeholder="Minimal 8 karakter + angka"
              className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
              Konfirmasi Kata Sandi
            </label>
            <input
              name="confirmPassword"
              type="password"
              required
              minLength={8}
              placeholder="Ulangi kata sandi baru"
              className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
          </div>

          <button
            type="submit"
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 rounded-xl text-sm font-bold transition-colors"
          >
            Simpan & Masuk ke Dashboard
          </button>
        </form>
      </div>
    </div>
  )
}
