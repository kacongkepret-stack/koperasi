"use client"

import { useState } from "react"
import {
  Building2,
  Calculator,
  CheckCircle2,
  CreditCard,
  FileSpreadsheet,
  Lock,
  PieChart,
  RotateCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  TrendingUp,
  Wallet,
} from "lucide-react"
import { formatRupiah } from "@/lib/utils"

type ShowcaseTab = "dashboard" | "pinjaman" | "payroll" | "member"

const PROPERTIES = [
  {
    id: "santhi",
    name: "Koperasi Hotel Grand Santhi",
    code: "GSD-DPS",
    members: 86,
    aset: 642500000,
    pinjaman: 284000000,
    shu: 48200000,
    iuran: 100000,
  },
  {
    id: "ubud",
    name: "Koperasi Ubud Sanctuary Resort",
    code: "USR-UBD",
    members: 134,
    aset: 1125000000,
    pinjaman: 512000000,
    shu: 91400000,
    iuran: 150000,
  },
  {
    id: "seminyak",
    name: "Koperasi Seminyak Beach Villa",
    code: "SBV-SMY",
    members: 42,
    aset: 298000000,
    pinjaman: 118000000,
    shu: 22950000,
    iuran: 100000,
  },
]

export function HeroWindowPreview() {
  const [propIdx, setPropIdx] = useState(0)
  const prop = PROPERTIES[propIdx]

  return (
    <div className="relative w-full">
      {/* Glow backdrop */}
      <div className="absolute -inset-4 bg-gradient-to-tr from-emerald-500/25 via-teal-400/15 to-indigo-500/20 rounded-[2rem] blur-2xl -z-10" />

      {/* Mac Window */}
      <div className="bg-white/95 backdrop-blur-xl rounded-2xl border border-slate-200/90 shadow-2xl shadow-slate-900/15 overflow-hidden">
        {/* Top Bar */}
        <div className="flex items-center justify-between px-4 py-2.5 bg-slate-100/80 border-b border-slate-200/80">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1 bg-white border border-slate-200 rounded-md text-[10px] font-mono text-slate-500 max-w-[230px] w-full truncate">
            <Lock size={10} className="text-emerald-600 shrink-0" />
            <span className="truncate">app.koperasihub.id/dashboard</span>
            <RotateCw size={10} className="ml-auto text-slate-400 shrink-0" />
          </div>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-700">
            LIVE SYNC
          </span>
        </div>

        {/* Interactive Property Switcher inside Hero Preview */}
        <div className="p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
                <Building2 size={14} />
              </div>
              <div>
                <div className="text-xs font-extrabold text-slate-900">{prop.name}</div>
                <div className="text-[10px] text-slate-400">
                  {prop.code} • {prop.members} Anggota Aktif
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
              {PROPERTIES.map((p, idx) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPropIdx(idx)}
                  className={`px-2 py-1 rounded-md text-[10px] font-bold transition-all ${
                    propIdx === idx
                      ? "bg-white text-emerald-700 shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {p.code.split("-")[1]}
                </button>
              ))}
            </div>
          </div>

          {/* 3 Mini Metric Cards */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
              <div className="text-[9px] font-bold uppercase text-slate-400">Total Aset Kas</div>
              <div className="text-xs sm:text-sm font-black text-slate-900 mt-1">
                {formatRupiah(prop.aset)}
              </div>
              <div className="text-[9px] text-emerald-600 font-semibold mt-0.5">+12.4% YoY</div>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
              <div className="text-[9px] font-bold uppercase text-slate-400">Pinjaman Aktif</div>
              <div className="text-xs sm:text-sm font-black text-blue-700 mt-1">
                {formatRupiah(prop.pinjaman)}
              </div>
              <div className="text-[9px] text-slate-500 font-medium mt-0.5">Auto-Lunas Aktif</div>
            </div>
            <div className="rounded-xl bg-emerald-600 text-white p-3">
              <div className="text-[9px] font-bold uppercase text-emerald-100">SHU Bersih</div>
              <div className="text-xs sm:text-sm font-black mt-1">{formatRupiah(prop.shu)}</div>
              <div className="text-[9px] text-emerald-100 font-medium mt-0.5">Cash-Basis Real</div>
            </div>
          </div>

          {/* Mini Cashflow Rows */}
          <div className="rounded-xl border border-slate-100 bg-white divide-y divide-slate-100 text-[11px]">
            <div className="px-3 py-2 flex items-center justify-between bg-slate-50/60">
              <span className="font-bold text-slate-700">Tutup Buku & Potongan Payroll</span>
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                1-Click Ready
              </span>
            </div>
            <div className="px-3 py-2 flex items-center justify-between">
              <span className="text-slate-600">Setoran Wajib ({prop.members} staf)</span>
              <span className="font-bold text-slate-900">
                {formatRupiah(prop.members * prop.iuran)}
              </span>
            </div>
            <div className="px-3 py-2 flex items-center justify-between">
              <span className="text-slate-600">Pelunasan Konpensasi & Tunai</span>
              <span className="font-bold text-emerald-600">Otomatis Masuk Rugi Laba</span>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Glass Badge Top-Left */}
      <div className="hidden sm:flex absolute -top-5 -left-6 bg-white/95 backdrop-blur-xl border border-slate-200/90 shadow-xl rounded-2xl px-3.5 py-2.5 items-center gap-2.5 z-20">
        <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
          <ShieldCheck size={16} />
        </div>
        <div>
          <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
            Isolasi Multi-Property
          </div>
          <div className="text-xs font-extrabold text-slate-900">Klik DPS / UBD / SMY di atas</div>
        </div>
      </div>

      {/* Floating Glass Badge Bottom-Right */}
      <div className="hidden sm:flex absolute -bottom-5 -right-4 bg-slate-900 text-white shadow-xl rounded-2xl px-4 py-2.5 items-center gap-2.5 z-20 border border-slate-700">
        <div className="w-7 h-7 rounded-lg bg-emerald-500 text-slate-950 flex items-center justify-center font-black">
          <FileSpreadsheet size={15} />
        </div>
        <div>
          <div className="text-[9px] font-bold uppercase tracking-wider text-emerald-400">
            Payroll HRD
          </div>
          <div className="text-xs font-bold">Export Excel & Slip PDF A5</div>
        </div>
      </div>
    </div>
  )
}

export function KoperasiShowcase() {
  const [activeTab, setActiveTab] = useState<ShowcaseTab>("dashboard")
  const [simAmount, setSimAmount] = useState(5000000)
  const [simTenor, setSimTenor] = useState(10)
  const [simZero, setSimZero] = useState(false)

  const rate = simZero ? 0 : 1.0
  const totalInterest = simAmount * (rate / 100) * simTenor
  const totalPay = simAmount + totalInterest
  const monthlyPay = totalPay / simTenor

  const tabs: Array<{ id: ShowcaseTab; label: string; icon: React.ElementType }> = [
    { id: "dashboard", label: "Multi-Property Hub", icon: Building2 },
    { id: "pinjaman", label: "Simulasi Pinjaman & 0%", icon: Calculator },
    { id: "payroll", label: "Potongan HRD & Kas", icon: FileSpreadsheet },
    { id: "member", label: "Portal Mobile Anggota", icon: Smartphone },
  ]

  return (
    <section id="showcase" className="max-w-7xl mx-auto px-6 py-20">
      <div className="text-center max-w-2xl mx-auto mb-10 space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900 text-white text-[10px] font-bold uppercase tracking-widest">
          <Sparkles size={12} className="text-emerald-400" /> Simulasi Produk Interaktif
        </div>
        <h2 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
          Lihat Cara Kerja KoperasiHub Secara Langsung
        </h2>
        <p className="text-sm text-slate-600">
          Klik tab di bawah untuk menguji kalkulator pinjaman, melihat format potongan HRD, hingga
          tampilan HP anggota.
        </p>
      </div>

      {/* Tab Selector */}
      <div className="flex flex-wrap justify-center gap-2 mb-8">
        {tabs.map((t) => {
          const Icon = t.icon
          const active = activeTab === t.id
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all border ${
                active
                  ? "bg-slate-900 text-white border-slate-900 shadow-lg shadow-slate-900/15"
                  : "bg-white text-slate-600 border-slate-200 hover:border-emerald-300 hover:text-slate-900"
              }`}
            >
              <Icon size={15} className={active ? "text-emerald-400" : "text-slate-400"} />
              {t.label}
            </button>
          )
        })}
      </div>

      {/* Window Showcase */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xl shadow-slate-900/10 overflow-hidden">
        <div className="px-5 py-3 bg-slate-100/80 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-rose-400" />
            <span className="w-3 h-3 rounded-full bg-amber-400" />
            <span className="w-3 h-3 rounded-full bg-emerald-400" />
          </div>
          <div className="text-[11px] font-mono text-slate-500 bg-white px-4 py-1 rounded-lg border border-slate-200">
            koperasihub.id / {activeTab}
          </div>
          <div className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-md hidden sm:block">
            Cash-Basis Verified
          </div>
        </div>

        <div className="p-6 sm:p-8 bg-slate-50/40">
          {activeTab === "dashboard" && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
              <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4">
                {PROPERTIES.map((p, idx) => (
                  <div
                    key={p.id}
                    className={`rounded-2xl p-5 border bg-white space-y-3 ${
                      idx === 0 ? "border-emerald-500 ring-2 ring-emerald-500/15" : "border-slate-200"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                        {p.code}
                      </span>
                      {idx === 0 && (
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                          Cabang Aktif
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">{p.name}</h3>
                    <div className="space-y-1.5 text-xs pt-2 border-t border-slate-100">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Anggota</span>
                        <span className="font-bold">{p.members} Staf</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Aset Kas</span>
                        <span className="font-bold text-emerald-700">{formatRupiah(p.aset)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">SHU Tahun Ini</span>
                        <span className="font-bold">{formatRupiah(p.shu)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="bg-slate-900 text-white rounded-2xl p-6 space-y-4">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                  <TrendingUp size={20} />
                </div>
                <h3 className="text-lg font-bold">Satu Akun Owner, Banyak Properti</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Owner & GM grup hotel bisa berpindah cabang dalam 1 klik lewat Property Switcher.
                  Pengurus tiap hotel hanya melihat data koperasinya sendiri — mustahil tertukar.
                </p>
              </div>
            </div>
          )}

          {activeTab === "pinjaman" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">
                    Coba Kalkulator Pinjaman Real-Time
                  </h3>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-700 bg-indigo-50 px-3 py-1 rounded-full cursor-pointer">
                    <input
                      type="checkbox"
                      checked={simZero}
                      onChange={(e) => setSimZero(e.target.checked)}
                    />
                    Mode Khusus 0%
                  </label>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-slate-600">Nominal Pinjaman</span>
                    <span className="font-black text-emerald-700 text-base">
                      {formatRupiah(simAmount)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1000000}
                    max={10000000}
                    step={500000}
                    value={simAmount}
                    onChange={(e) => setSimAmount(Number(e.target.value))}
                    className="w-full accent-emerald-600 cursor-pointer"
                  />
                </div>

                <div className="space-y-2">
                  <span className="text-xs font-semibold text-slate-600 block">Tenor Cicilan</span>
                  <div className="grid grid-cols-5 gap-2">
                    {[3, 5, 6, 8, 10].map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setSimTenor(t)}
                        className={`py-2 rounded-lg text-xs font-bold border ${
                          simTenor === t
                            ? "bg-emerald-600 text-white border-emerald-600"
                            : "bg-slate-50 text-slate-700 border-slate-200"
                        }`}
                      >
                        {t} Bln
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl bg-slate-900 text-white p-4 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] uppercase text-slate-400 font-bold">
                      Potongan Gaji / Bulan
                    </div>
                    <div className="text-xl font-black text-emerald-400">
                      {formatRupiah(monthlyPay)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] uppercase text-slate-400 font-bold">
                      Total Pengembalian
                    </div>
                    <div className="text-sm font-bold">{formatRupiah(totalPay)}</div>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-xl font-black text-slate-900">
                  Mendukung Pinjaman Reguler, 0% Saldo Awal, Konpensasi & Pelunasan Tunai
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Anggota masih punya hutang tapi perlu pinjam baru? Fitur{" "}
                  <strong>Pelunasan Konpensasi</strong> otomatis memotong pencairan baru untuk
                  menutup pinjaman lama, mencatat laba bunga ke Rugi Laba, dan mencetak slip bukti
                  PDF ukuran A5 siap tanda tangan.
                </p>
                <div className="grid grid-cols-2 gap-3 text-xs font-semibold">
                  <div className="bg-white p-3 rounded-xl border border-slate-200 flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-emerald-600 shrink-0" /> Auto-Lunas saat Tenor Penuh
                  </div>
                  <div className="bg-white p-3 rounded-xl border border-slate-200 flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-emerald-600 shrink-0" /> Slip Bukti PDF A5 Otomatis
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "payroll" && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Preview Daftar Potongan Payroll HRD (Otomatis Export Excel & PDF)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Angka cicilan ke- akan otomatis naik begitu Admin menekan tombol Tutup Buku Bulanan.
                  </p>
                </div>
                <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 w-fit">
                  Anti Double-Posting Lock
                </span>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3">Nama Karyawan</th>
                      <th className="px-4 py-3">Departemen</th>
                      <th className="px-4 py-3 text-right">Iuran Wajib</th>
                      <th className="px-4 py-3 text-right">Cicilan Pinjaman</th>
                      <th className="px-4 py-3 text-center">Potongan Ke</th>
                      <th className="px-4 py-3 text-right">Total Potong Gaji</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <tr>
                      <td className="px-4 py-2.5 font-bold">I Wayan Sudarma</td>
                      <td className="px-4 py-2.5">Engineering</td>
                      <td className="px-4 py-2.5 text-right">{formatRupiah(100000)}</td>
                      <td className="px-4 py-2.5 text-right">{formatRupiah(550000)}</td>
                      <td className="px-4 py-2.5 text-center font-semibold text-emerald-700">KE 4</td>
                      <td className="px-4 py-2.5 text-right font-black">{formatRupiah(650000)}</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-bold">Ni Luh Putu Sari</td>
                      <td className="px-4 py-2.5">Front Office</td>
                      <td className="px-4 py-2.5 text-right">{formatRupiah(100000)}</td>
                      <td className="px-4 py-2.5 text-right">{formatRupiah(330000)}</td>
                      <td className="px-4 py-2.5 text-center font-semibold text-emerald-700">KE 2</td>
                      <td className="px-4 py-2.5 text-right font-black">{formatRupiah(430000)}</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-bold">Made Wirawan</td>
                      <td className="px-4 py-2.5">F&amp;B Service</td>
                      <td className="px-4 py-2.5 text-right">{formatRupiah(100000)}</td>
                      <td className="px-4 py-2.5 text-right">-</td>
                      <td className="px-4 py-2.5 text-center text-slate-400">-</td>
                      <td className="px-4 py-2.5 text-right font-black">{formatRupiah(100000)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === "member" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
              <div className="max-w-[300px] mx-auto w-full bg-slate-900 rounded-[2.2rem] p-3 shadow-2xl border-4 border-slate-800">
                <div className="bg-slate-50 rounded-[1.7rem] overflow-hidden p-4 space-y-3">
                  <div className="flex items-center justify-between text-[10px] font-bold text-slate-500">
                    <span>09:41</span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-900 text-white text-[9px]">
                      Portal Anggota
                    </span>
                    <span>5G</span>
                  </div>

                  <div className="bg-gradient-to-r from-emerald-600 to-teal-700 rounded-xl p-4 text-white space-y-1">
                    <div className="text-[10px] text-emerald-100">Total Simpanan Saya</div>
                    <div className="text-xl font-black">{formatRupiah(4850000)}</div>
                    <div className="text-[10px] text-emerald-100 pt-1">
                      Est. SHU Tahun Ini: +Rp 620.000
                    </div>
                  </div>

                  <div className="bg-white rounded-xl p-3 border border-slate-200 space-y-2">
                    <div className="flex justify-between text-[11px]">
                      <span className="font-bold text-slate-800">Pinjaman Berjalan</span>
                      <span className="font-bold text-amber-600">Ke 4 / 10</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div className="w-[40%] h-full bg-emerald-500 rounded-full" />
                    </div>
                    <div className="text-[10px] text-slate-500">
                      Sisa Pokok: {formatRupiah(3000000)}
                    </div>
                  </div>

                  <div className="bg-white rounded-xl p-3 border border-slate-200 flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                      <PieChart size={13} className="text-emerald-600" /> Aset Koperasi Transparan
                    </span>
                    <span className="font-bold text-emerald-700">Live</span>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-xl font-black text-slate-900">
                  Karyawan Cek Saldo & Ajukan Pinjaman Sendiri Tanpa Chat Admin
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Admin koperasi cukup isikan email karyawan saat menambah anggota — sistem membuatkan
                  PIN login sementara 8 digit. Anggota dapat login dari HP untuk memantau saldo
                  simpanan wajib, estimasi SHU, sisa hutang, dan mengajukan pinjaman baru.
                </p>
                <div className="flex flex-wrap gap-2 text-xs font-bold">
                  <span className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 flex items-center gap-1.5">
                    <Wallet size={14} className="text-emerald-600" /> Transparansi Real-Time
                  </span>
                  <span className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 flex items-center gap-1.5">
                    <CreditCard size={14} className="text-indigo-600" /> Pengajuan Pinjaman Online
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
