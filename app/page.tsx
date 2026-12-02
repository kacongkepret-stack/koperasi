import Link from "next/link"
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  FileSpreadsheet,
  Lock,
  PieChart,
  ShieldCheck,
  Sparkles,
  Wallet,
  XCircle,
} from "lucide-react"
import { PLANS } from "@/lib/plans"
import { formatRupiah } from "@/lib/utils"
import { getUserContext } from "@/lib/tenant"
import { HeroWindowPreview, KoperasiShowcase } from "@/components/landing/KoperasiShowcase"

export const dynamic = "force-dynamic"

export default async function LandingPage() {
  const { user } = await getUserContext()

  const pillars = [
    {
      title: "Multi-Property Switcher",
      desc: "Kelola koperasi beberapa hotel atau unit bisnis sekaligus dari satu akun Owner, dengan isolasi database terpisah total per properti.",
      badge: "Multi-Tenant SaaS",
      icon: Building2,
      color: "text-emerald-600 bg-emerald-500/10",
      badgeColor: "text-emerald-700 bg-emerald-500/10",
    },
    {
      title: "Akuntansi Cash-Basis Murni",
      desc: "Pendapatan bunga dan laba hanya tercatat ke Rugi Laba setelah diposting masuk ke kas. Tidak ada angka piutang fiktif di laporan.",
      badge: "Zero Fictive Asset",
      icon: ShieldCheck,
      color: "text-indigo-600 bg-indigo-500/10",
      badgeColor: "text-indigo-700 bg-indigo-500/10",
    },
    {
      title: "Pinjaman, 0% & Konpensasi",
      desc: "Atur pinjaman berbunga normal, pinjaman 0% saldo awal, pelunasan tunai dipercepat, hingga potong pinjaman lama + cetak slip PDF A5.",
      badge: "Auto-Lunas Engine",
      icon: CreditCard,
      color: "text-blue-600 bg-blue-500/10",
      badgeColor: "text-blue-700 bg-blue-500/10",
    },
    {
      title: "Tutup Buku & Payroll HRD",
      desc: "Ekspor daftar potongan gaji Excel dalam 1 klik, lalu kunci tutup buku bulanan untuk seluruh anggota dan peminjam secara atomik.",
      badge: "1-Click Monthly Close",
      icon: FileSpreadsheet,
      color: "text-amber-600 bg-amber-500/10",
      badgeColor: "text-amber-700 bg-amber-500/10",
    },
  ]

  return (
    <div className="min-h-screen bg-slate-50/35 text-slate-900 relative overflow-x-hidden">
      {/* Subtle Architectural Ambient Glows */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 w-[600px] h-[600px] bg-emerald-500/10 rounded-full blur-[140px]" />
        <div className="absolute top-24 -right-40 w-[520px] h-[520px] bg-indigo-500/10 rounded-full blur-[140px]" />
      </div>

      {/* Navbar */}
      <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-xl border-b border-slate-200/70">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 group">
            <img src="/Logo.png" alt="KoperasiHub" className="h-8 w-8 object-contain" />
            <span className="text-base font-black tracking-tight text-slate-900">
              Koperasi<span className="text-emerald-600">Hub</span>
            </span>
            <span className="hidden md:inline-block text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
              Multi-Property
            </span>
          </Link>

          <div className="flex items-center gap-4 sm:gap-6">
            <a
              href="#showcase"
              className="text-xs font-semibold text-slate-600 hover:text-slate-900 hidden md:inline"
            >
              Simulasi
            </a>
            <Link
              href="/pricing"
              className="text-xs font-semibold text-slate-600 hover:text-slate-900 hidden sm:inline"
            >
              Harga
            </Link>
            <div className="h-4 w-px bg-slate-200 hidden sm:block" />
            {user ? (
              <Link
                href="/dashboard"
                className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-full text-xs font-bold shadow-sm transition-all flex items-center gap-1.5"
              >
                Buka Dashboard <ArrowRight size={14} />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="text-xs font-bold text-slate-700 hover:text-slate-900"
                >
                  Masuk
                </Link>
                <Link
                  href="/register"
                  className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white px-4 py-2 rounded-full text-xs font-bold shadow-md shadow-emerald-600/20 transition-all flex items-center gap-1.5"
                >
                  Coba Gratis 14 Hari <ArrowRight size={14} />
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* ASYMMETRIC SPLIT HERO */}
      <section className="relative z-10 max-w-7xl mx-auto px-6 pt-14 pb-24 lg:pt-20 lg:pb-28">
        <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-14">
          {/* Left Copy */}
          <div className="flex-1 text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 text-[10px] font-bold uppercase tracking-widest mb-6">
              <Sparkles size={13} /> Operating System Koperasi Karyawan &amp; Hotel
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-black tracking-tight text-slate-900 leading-[1.15] mb-5">
              <span>Koperasi Multi-Properti</span>
              <span className="block mt-1 bg-clip-text text-transparent bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-600">
                Otomatis &amp; Cash-Basis.
              </span>
            </h1>

            <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed max-w-xl mb-8">
              Tinggalkan rekap Excel manual yang rawan selisih. KoperasiHub menghubungkan{" "}
              <strong>Simpanan Wajib, Pinjaman, Konpensasi, Potongan Gaji HRD, Arus Kas,</strong>{" "}
              hingga <strong>Pembagian SHU</strong> untuk satu maupun puluhan cabang properti dalam
              satu platform cloud.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href={user ? "/dashboard" : "/register"}
                className="px-6 py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold shadow-xl shadow-slate-900/15 transition-all flex items-center gap-2"
              >
                {user ? "Masuk ke Workspace" : "Mulai Trial Gratis 14 Hari"} <ArrowRight size={15} />
              </Link>
              <a
                href="#showcase"
                className="px-5 py-3.5 rounded-2xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-800 border border-emerald-500/20 text-xs sm:text-sm font-bold transition-all"
              >
                Coba Simulasi Live
              </a>
              <Link
                href="/pricing"
                className="px-3 py-2 text-xs font-bold text-slate-600 hover:text-slate-900"
              >
                Lihat Paket →
              </Link>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-200/70 flex flex-wrap gap-6 text-xs text-slate-500 font-medium">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 size={14} className="text-emerald-600" /> Tanpa Kartu Kredit
              </span>
              <span className="flex items-center gap-1.5">
                <Lock size={14} className="text-emerald-600" /> Isolasi Data Per Properti
              </span>
              <span className="flex items-center gap-1.5">
                <PieChart size={14} className="text-emerald-600" /> Export Excel &amp; PDF Resmi
              </span>
            </div>
          </div>

          {/* Right Interactive Mac Window Preview */}
          <div className="flex-1 w-full">
            <HeroWindowPreview />
          </div>
        </div>
      </section>

      {/* ENTERPRISE COMPLIANCE & TRUST BAR */}
      <section className="px-6 max-w-7xl mx-auto -mt-10 mb-20 relative z-20">
        <div className="bg-white/95 backdrop-blur-xl border border-slate-200/80 rounded-2xl p-5 sm:p-6 shadow-lg shadow-slate-900/5">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-5 divide-y lg:divide-y-0 lg:divide-x divide-slate-200/70">
            <div className="flex items-center gap-3.5 w-full lg:w-1/3 pt-2 lg:pt-0 lg:pr-5">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
                <ShieldCheck size={20} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-xs font-bold text-slate-900">Standar Akuntansi Cash-Basis</p>
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700">
                    Real Cash
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                  Laba bunga &amp; SHU hanya diakui saat uang kas benar-benar diposting masuk.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 w-full lg:w-1/3 pt-4 lg:pt-0 lg:px-5">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center shrink-0">
                <Lock size={20} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-xs font-bold text-slate-900">Transaksi Database Atomik</p>
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700">
                    Audit Log
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                  Semua tutup buku, pelunasan, &amp; konpensasi tercatat utuh di server + Audit Log.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 w-full lg:w-1/3 pt-4 lg:pt-0 lg:pl-5">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center shrink-0">
                <FileSpreadsheet size={20} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-xs font-bold text-slate-900">Sinkron Payroll HRD</p>
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-blue-100 text-blue-700">
                    Excel • PDF A5
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                  Daftar potongan gaji bulanan, slip pelunasan A5, &amp; neraca siap cetak 1 klik.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4 CORE PILLARS */}
      <section className="px-6 max-w-7xl mx-auto mb-10 relative z-10">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-indigo-500/10 border border-indigo-500/20 text-indigo-700 text-[10px] font-bold uppercase tracking-widest mb-4">
            <Sparkles size={13} /> 4 Pilar Utama KoperasiHub
          </div>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 mb-3">
            Solusi Modern Pengganti Rekap Excel Manual
          </h2>
          <p className="text-sm text-slate-600">
            Setiap alur dirancang sesuai siklus gajian bulanan HRD dan pertanggungjawaban RAT tahunan.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {pillars.map((p) => {
            const Icon = p.icon
            return (
              <a
                key={p.title}
                href="#showcase"
                className="bg-white/90 backdrop-blur-xl border border-slate-200/80 hover:border-emerald-400 rounded-2xl p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg flex flex-col justify-between group"
              >
                <div>
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center mb-5 group-hover:scale-110 transition-transform ${p.color}`}
                  >
                    <Icon size={21} />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 mb-2 group-hover:text-emerald-700 transition-colors">
                    {p.title}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{p.desc}</p>
                </div>
                <div className="pt-5 mt-5 border-t border-slate-100 flex items-center justify-between">
                  <span
                    className={`text-[9px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md ${p.badgeColor}`}
                  >
                    {p.badge}
                  </span>
                  <ChevronRight
                    size={14}
                    className="text-slate-400 group-hover:text-emerald-600 group-hover:translate-x-1 transition-all"
                  />
                </div>
              </a>
            )
          })}
        </div>
      </section>

      {/* INTERACTIVE SHOWCASE */}
      <KoperasiShowcase />

      {/* BEFORE VS AFTER COMPARISON */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-3xl bg-white border border-rose-200/70 p-7 space-y-4">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-rose-100 text-rose-700">
              Cara Lama (Excel &amp; Manual)
            </span>
            <h3 className="text-xl font-black text-slate-900">
              Rumus Rusak, Saldo Selisih &amp; Anggota Harus Tanya Admin
            </h3>
            <ul className="space-y-3 text-xs text-slate-600">
              <li className="flex items-start gap-2.5">
                <XCircle size={16} className="text-rose-500 shrink-0 mt-0.5" />
                <span>File Excel terpisah antar cabang, rawan salah copy rumus saat tutup buku.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <XCircle size={16} className="text-rose-500 shrink-0 mt-0.5" />
                <span>Salah klik posting ganda atau lupa menaikkan nomor cicilan ke-.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <XCircle size={16} className="text-rose-500 shrink-0 mt-0.5" />
                <span>Bingung menghitung sisa pokok + bunga saat ada pelunasan tunai atau konpensasi.</span>
              </li>
            </ul>
          </div>

          <div className="rounded-3xl bg-slate-900 text-white border border-slate-800 p-7 space-y-4 shadow-xl">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              Dengan KoperasiHub SaaS
            </span>
            <h3 className="text-xl font-black">
              Tutup Buku 1-Klik, Bukti PDF Otomatis &amp; Transparan 24 Jam
            </h3>
            <ul className="space-y-3 text-xs text-slate-300">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 size={16} className="text-emerald-400 shrink-0 mt-0.5" />
                <span>Satu dashboard cloud untuk semua properti dengan laporan terpisah otomatis.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 size={16} className="text-emerald-400 shrink-0 mt-0.5" />
                <span>Penguncian bulan berjalan mencegah double-deduction secara sistemik.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 size={16} className="text-emerald-400 shrink-0 mt-0.5" />
                <span>Anggota login sendiri untuk cek tabungan, estimasi SHU, dan progres cicilan.</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* PRICING PREVIEW */}
      <section className="max-w-7xl mx-auto px-6 py-16 border-t border-slate-200/70">
        <div className="text-center max-w-xl mx-auto mb-12">
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Investasi Terjangkau untuk Akuntabilitas Koperasi Anda
          </h2>
          <p className="text-sm text-slate-500 mt-2">
            Mulai gratis 14 hari di Paket Pro. Tanpa biaya setup, bisa upgrade kapan saja.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {Object.values(PLANS)
            .filter((plan) => plan.allowCheckout)
            .map((plan) => (
            <div
              key={plan.id}
              className={`bg-white rounded-2xl p-6 border flex flex-col justify-between transition-all hover:shadow-lg ${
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
                  <span className="text-2xl font-black text-slate-900">
                    {formatRupiah(plan.price)}
                  </span>
                  <span className="text-xs text-slate-500"> / bulan</span>
                </div>
                <div className="text-xs font-semibold text-emerald-700 bg-emerald-50 rounded-xl px-3 py-2.5 mb-4 space-y-1">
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
                Mulai Trial 14 Hari
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* FINAL CTA BANNER */}
      <section className="max-w-7xl mx-auto px-6 pb-20">
        <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950 text-white p-8 sm:p-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8 shadow-2xl relative overflow-hidden">
          <div className="absolute -right-12 -bottom-12 opacity-10 text-emerald-400 pointer-events-none">
            <Wallet size={240} />
          </div>
          <div className="space-y-3 max-w-xl relative z-10">
            <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">
              Siap Modernisasi Koperasi Anda?
            </span>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
              Buat Workspace Koperasi Properti Anda dalam 2 Menit
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Nikmati seluruh fitur Multi-Property, Simpan Pinjam, Payroll Export, dan Laporan SHU
              secara gratis selama 14 hari pertama.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 relative z-10 shrink-0">
            <Link
              href={user ? "/dashboard" : "/register"}
              className="px-6 py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-black shadow-lg transition-all flex items-center gap-2"
            >
              {user ? "Buka Dashboard" : "Daftar Gratis Sekarang"} <ArrowRight size={16} />
            </Link>
            <Link
              href="/login"
              className="px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/15 text-sm font-bold transition-all"
            >
              Masuk Akun
            </Link>
          </div>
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
          <div className="flex flex-wrap gap-5 font-semibold">
            <Link href="/manual" className="hover:text-slate-900">
              Panduan Sistem
            </Link>
            <Link href="/pricing" className="hover:text-slate-900">
              Harga
            </Link>
            <Link href="/terms" className="hover:text-slate-900">
              Syarat & Ketentuan
            </Link>
            <Link href="/privacy" className="hover:text-slate-900">
              Privasi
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
