import Link from "next/link"
import { ArrowLeft, FileCheck2 } from "lucide-react"

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-4xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-bold text-slate-900 text-sm">
            <img src="/Logo.png" alt="KoperasiHub" className="h-7 w-7 object-contain" />
            <span>KoperasiHub SaaS</span>
          </Link>
          <Link
            href="/"
            className="text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1.5"
          >
            <ArrowLeft size={14} /> Kembali ke Beranda
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-10 space-y-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-200/70 text-slate-800 text-[11px] font-bold">
            <FileCheck2 size={13} /> Ketentuan Layanan
          </div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">
            Syarat &amp; Ketentuan KoperasiHub
          </h1>
          <p className="text-xs text-slate-500">Terakhir diperbarui: Desember 2026</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-5 text-xs sm:text-sm text-slate-600 leading-relaxed shadow-sm">
          <section className="space-y-1.5">
            <h2 className="text-sm font-bold text-slate-900">1. Ruang Lingkup Layanan</h2>
            <p>
              KoperasiHub menyediakan perangkat lunak manajemen koperasi karyawan berbasis cloud
              multi-properti meliputi pencatatan anggota, simpanan, pinjaman, pelunasan konpensasi,
              perhitungan SHU, dan laporan payroll HRD. KoperasiHub bukan lembaga perbankan atau
              penyedia dana pinjaman.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-sm font-bold text-slate-900">2. Akun &amp; Tanggung Jawab Pengurus</h2>
            <p>
              Pengurus atau Owner properti bertanggung jawab menjaga kerahasiaan kredensial login,
              memverifikasi keakuratan data anggota, serta memastikan setiap persetujuan pinjaman dan
              tutup buku bulanan dilakukan sesuai AD/ART koperasi masing-masing.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-sm font-bold text-slate-900">3. Masa Uji Coba, Langganan &amp; Kuota</h2>
            <p>
              Workspace baru mendapatkan masa uji coba gratis selama 14 hari. Perpanjangan paket atau
              penambahan kuota anggota aktif mengikuti tarif paket yang dipilih pada halaman{" "}
              <Link href="/pricing" className="text-emerald-700 font-semibold underline">
                Harga
              </Link>
              . Data historis tetap aman dan dapat diakses kembali setelah pembaruan langganan.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-sm font-bold text-slate-900">4. Ketersediaan Sistem &amp; Dukungan</h2>
            <p>
              Kami menjaga ketersediaan server di wilayah Asia Tenggara (Singapura) dengan pencadangan
              rutin dan audit log untuk setiap mutasi transaksi krusial.
            </p>
          </section>
        </div>
      </main>
    </div>
  )
}
