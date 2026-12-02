import Link from "next/link"
import { ArrowLeft, ShieldCheck } from "lucide-react"

export default function PrivacyPage() {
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
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
            <ShieldCheck size={13} /> Perlindungan Data Multi-Tenant
          </div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">
            Kebijakan Privasi KoperasiHub
          </h1>
          <p className="text-xs text-slate-500">Terakhir diperbarui: Desember 2026</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-5 text-xs sm:text-sm text-slate-600 leading-relaxed shadow-sm">
          <section className="space-y-1.5">
            <h2 className="text-sm font-bold text-slate-900">1. Data yang Kami Simpan</h2>
            <p>
              Sistem hanya menyimpan data yang diperlukan untuk operasional koperasi: identitas
              anggota (NIK, nama, departemen, nomor telepon/email opsional), saldo simpanan, data
              pinjaman, transaksi kas, serta catatan audit aktivitas pengurus.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-sm font-bold text-slate-900">2. Isolasi Data Antar Properti</h2>
            <p>
              Setiap properti dan tenant diisolasi berdasarkan <code>tenant_id</code> dan{" "}
              <code>property_id</code> serta diverifikasi di sisi server pada setiap permintaan
              membaca atau mengubah data. Pengurus atau anggota suatu properti tidak dapat mengakses
              data milik organisasi lain.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-sm font-bold text-slate-900">3. Keamanan Autentikasi &amp; Audit</h2>
            <p>
              Autentikasi dikelola menggunakan token sesi terenkripsi. Setiap perubahan sensitif
              seperti persetujuan pinjaman, pencairan, tutup buku, maupun perubahan profil anggota
              dicatat dalam Audit Log untuk keperluan transparansi pengurus.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-sm font-bold text-slate-900">4. Hak Kepemilikan Data</h2>
            <p>
              Seluruh data keanggotaan dan keuangan merupakan hak milik penuh organisasi koperasi
              Anda dan dapat diekspor kapan saja melalui menu Laporan ke format Excel (
              <code>.xlsx</code>) maupun PDF.
            </p>
          </section>
        </div>
      </main>
    </div>
  )
}
