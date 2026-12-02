import Link from "next/link"
import {
  BookOpen,
  Users,
  CreditCard,
  FileSpreadsheet,
  Lock,
  ArrowLeft,
  CheckCircle2,
} from "lucide-react"

export default function ManualPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-4xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-bold text-slate-900 text-sm">
            <img src="/Logo.png" alt="KoperasiHub" className="h-7 w-7 object-contain" />
            <span>KoperasiHub Panduan</span>
          </Link>
          <Link
            href="/"
            className="text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1.5"
          >
            <ArrowLeft size={14} /> Kembali ke Beranda
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-10 space-y-8">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
            <BookOpen size={13} /> Panduan Operasional Standar (SOP)
          </div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">
            Panduan Pengurus, HRD &amp; Anggota KoperasiHub
          </h1>
          <p className="text-sm text-slate-600">
            Dokumentasi ringkas alur kerja bulanan koperasi berbasis metode akuntansi{" "}
            <strong>Cash-Basis</strong> agar pembukuan payroll, pinjaman, dan SHU selalu sinkron.
          </p>
        </div>

        <div className="grid gap-5">
          <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Users size={18} className="text-emerald-600" /> 1. Manajemen Anggota &amp; Portal PIN
            </h2>
            <ul className="space-y-2 text-xs text-slate-600 leading-relaxed">
              <li className="flex gap-2">
                <CheckCircle2 size={15} className="text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Tambah / Import Massal:</strong> Pengurus dapat menambah anggota satu per satu
                  atau mengunggah file Excel (<code>.xlsx</code>) menggunakan tombol{" "}
                  <strong>Import Excel</strong> di menu Anggota.
                </span>
              </li>
              <li className="flex gap-2">
                <CheckCircle2 size={15} className="text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Aktivasi Login Anggota Migrasi:</strong> Anggota hasil migrasi yang belum
                  memiliki akun portal dapat diaktifkan atau di-reset PIN sementaranya lewat tombol{" "}
                  <strong>Aktivasi / Reset PIN</strong> di tabel anggota.
                </span>
              </li>
            </ul>
          </section>

          <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <CreditCard size={18} className="text-emerald-600" /> 2. Alur Pinjaman, Konpensasi &amp; 0%
            </h2>
            <ul className="space-y-2 text-xs text-slate-600 leading-relaxed">
              <li className="flex gap-2">
                <CheckCircle2 size={15} className="text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Pinjaman Reguler &amp; Saldo Awal (0%):</strong> Mendukung pencairan baru
                  dengan bunga standar maupun pencatatan pinjaman berjalan dari periode sebelum sistem.
                </span>
              </li>
              <li className="flex gap-2">
                <CheckCircle2 size={15} className="text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Pelunasan Konpensasi (Top-Up):</strong> Jika anggota masih memiliki sisa
                  hutang aktif dan mengajukan pinjaman baru, sistem otomatis memotong sisa pokok
                  pinjaman lama ditambah 1x bunga berjalan, lalu mencetak{" "}
                  <strong>Slip Bukti A5</strong>.
                </span>
              </li>
            </ul>
          </section>

          <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Lock size={18} className="text-emerald-600" /> 3. Tutup Buku Bulanan &amp; Idempotency
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Setiap akhir bulan (setelah HRD memotong gaji sesuai tab{" "}
              <strong>Daftar Potongan HRD</strong>), buka menu{" "}
              <strong>Pengaturan → Proses Bulanan</strong> dan jalankan{" "}
              <strong>Proses Setoran Wajib</strong> serta <strong>Proses Cicilan Pinjaman</strong>.
              Kedua tombol dikunci otomatis per bulan kalender sehingga tidak bisa terproses ganda.
            </p>
          </section>

          <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <FileSpreadsheet size={18} className="text-emerald-600" /> 4. Pembagian SHU &amp; Laporan
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Laba bunga tahunan otomatis dipotong <strong>5% Jasa Pengurus</strong> dan{" "}
              <strong>95% SHU Bersih</strong> dibagikan merata kepada seluruh anggota berstatus{" "}
              <strong>Aktif</strong>. Pengurus dapat mengunduh rekap Excel multi-sheet dan PDF resmi
              langsung dari menu Laporan.
            </p>
          </section>
        </div>
      </main>
    </div>
  )
}
