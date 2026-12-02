import Link from "next/link"
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  CreditCard,
  FileSpreadsheet,
  Lock,
  PieChart,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react"
import { PLANS } from "@/lib/plans"
import { formatRupiah } from "@/lib/utils"
import { getUserContext } from "@/lib/tenant"

export const dynamic = "force-dynamic"

export default async function LandingPage() {
  const { user } = await getUserContext()

  const features = [
    {
      icon: Building2,
      title: "Arsitektur Multi-Property",
      desc: "Kelola 1 hingga puluhan unit koperasi hotel atau cabang perusahaan dalam satu akun grup dengan isolasi pembukuan 100% terpisah.",
    },
    {
      icon: ShieldCheck,
      title: "Akuntansi Cash-Basis Murni",
      desc: "Bunga dan pendapatan hanya diakui saat benar-benar diposting masuk ke kas. Nol aset fiktif, neraca selalu akurat.",
    },
    {
      icon: Wallet,
      title: "Tutup Buku Massal 1-Klik",
      desc: "Proses Simpanan Wajib & Cicilan Pinjaman ratusan anggota sekaligus di akhir bulan lengkap dengan penguncian anti double-posting.",
    },
    {
      icon: CreditCard,
      title: "Pinjaman Reguler, 0% & Konpensasi",
      desc: "Mendukung pinjaman berbunga, pinjaman saldo awal 0%, pelunasan tunai dipercepat, hingga potong pinjaman lama + cetak slip PDF A5.",
    },
    {
      icon: FileSpreadsheet,
      title: "Export Payroll HRD (Excel & PDF)",
      desc: "Generate otomatis daftar potongan gaji bulanan, buku saldo anggota, laporan Rugi Laba 12 bulan, dan Arus Kas historis.",
    },
    {
      icon: Users,
      title: "Portal Self-Service Anggota",
      desc: "Karyawan dapat login untuk memantau saldo pokok, wajib, estimasi SHU tahun berjalan, progres cicilan, dan pengajuan pinjaman online.",
    },
  ]

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-xl border-b border-slate-200/70">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <img src="/Logo.png" alt="KoperasiHub" className="h-8 w-8 object-contain" />
            <span className="text-base font-black tracking-tight text-slate-900">
              Koperasi<span className="text-emerald-600">Hub</span>
            </span>
          </Link>

          <div className="flex items-center gap-4">
            <Link
              href="/pricing"
              className="text-xs font-semibold text-slate-600 hover:text-slate-900 hidden sm:inline"
            >
              Harga Paket
            </Link>
            {user ? (
              <Link
                href="/dashboard"
                className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-full text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5"
              >
                Buka Dashboard <ArrowRight size={14} />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="text-xs font-semibold text-slate-700 hover:text-slate-900"
                >
                  Masuk
                </Link>
                <Link
                  href="/register"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-full text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5"
                >
                  Coba Gratis 14 Hari <ArrowRight size={14} />
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-7xl mx-auto px-6 pt-16 pb-20 lg:pt-24 lg:pb-28">
        <div className="max-w-3xl mx-auto text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold uppercase tracking-wider">
            <Sparkles size={13} /> Platform SaaS Koperasi Karyawan Multi-Property
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-slate-900 leading-[1.12]">
            Kelola Koperasi Hotel & Perusahaan{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-teal-500">
              Tanpa Pusing Rekap Excel
            </span>
          </h1>

          <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Satu platform cloud multi-cabang untuk mencatat simpanan wajib, pinjaman karyawan,
            potongan payroll HRD, arus kas cash-basis, hingga pembagian SHU secara otomatis.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link
              href={user ? "/dashboard" : "/register"}
              className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold shadow-lg shadow-slate-900/15 transition-all flex items-center justify-center gap-2"
            >
              {user ? "Masuk ke Workspace" : "Mulai Trial Gratis 14 Hari"} <ArrowRight size={16} />
            </Link>
            <Link
              href="/pricing"
              className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-sm font-bold transition-all"
            >
              Lihat Paket & Harga
            </Link>
          </div>

          <div className="pt-6 flex flex-wrap items-center justify-center gap-6 text-xs font-medium text-slate-500">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 size={15} className="text-emerald-600" /> Tanpa Kartu Kredit Saat Trial
            </span>
            <span className="flex items-center gap-1.5">
              <Lock size={15} className="text-emerald-600" /> Isolasi Data Per Properti
            </span>
            <span className="flex items-center gap-1.5">
              <PieChart size={15} className="text-emerald-600" /> Audit Trail & Laporan Resmi
            </span>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="max-w-7xl mx-auto px-6 py-16 border-t border-slate-200/70">
        <div className="text-center max-w-xl mx-auto mb-12">
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Dirancang Khusus untuk Standar Operasional Koperasi Modern
          </h2>
          <p className="text-sm text-slate-500 mt-2">
            Semua kebutuhan pengurus koperasi, finance, HRD payroll, dan anggota dalam satu sistem terpadu.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f) => (
            <div
              key={f.title}
              className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-xs hover:shadow-md hover:border-emerald-200 transition-all"
            >
              <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center mb-4">
                <f.icon size={22} />
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-2">{f.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing Preview */}
      <section className="max-w-7xl mx-auto px-6 py-16 border-t border-slate-200/70">
        <div className="text-center max-w-xl mx-auto mb-12">
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Paket Fleksibel Sesuai Ukuran Properti Anda
          </h2>
          <p className="text-sm text-slate-500 mt-2">
            Mulai gratis 14 hari dengan fitur lengkap paket Pro. Upgrade atau tambah kuota kapan saja.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {Object.values(PLANS).map((plan) => (
            <div
              key={plan.id}
              className={`bg-white rounded-2xl p-6 border flex flex-col justify-between ${
                plan.popular
                  ? "border-emerald-500 ring-2 ring-emerald-500/20 shadow-lg"
                  : "border-slate-200 shadow-xs"
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-bold text-slate-900">{plan.label}</span>
                  {plan.popular && (
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                      Populer
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mb-4">{plan.tagline}</p>
                <div className="mb-5">
                  {plan.price > 0 ? (
                    <>
                      <span className="text-2xl font-black text-slate-900">
                        {formatRupiah(plan.price)}
                      </span>
                      <span className="text-xs text-slate-500"> / bulan</span>
                    </>
                  ) : (
                    <span className="text-2xl font-black text-slate-900">Custom</span>
                  )}
                </div>
                <div className="text-xs font-semibold text-emerald-700 bg-emerald-50 rounded-lg px-3 py-2 mb-4 space-y-1">
                  <div>{plan.membersDesc}</div>
                  <div>{plan.propertiesDesc}</div>
                </div>
                <ul className="space-y-2 mb-6">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2 text-xs text-slate-600">
                      <CheckCircle2 size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                href="/register"
                className={`w-full py-2.5 rounded-xl text-xs font-bold text-center transition-colors ${
                  plan.popular
                    ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                    : "bg-slate-900 hover:bg-slate-800 text-white"
                }`}
              >
                {plan.allowCheckout ? "Mulai Trial 14 Hari" : "Hubungi Kami"}
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-8 px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2 font-bold text-slate-800">
            <img src="/Logo.png" alt="Logo" className="h-5 w-5 object-contain" />
            KoperasiHub SaaS
          </div>
          <div>Platform Manajemen Koperasi Simpan Pinjam Multi-Properti.</div>
          <div className="flex gap-4">
            <Link href="/pricing" className="hover:text-slate-900">
              Harga
            </Link>
            <Link href="/login" className="hover:text-slate-900">
              Masuk
            </Link>
            <Link href="/register" className="hover:text-slate-900">
              Daftar
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
