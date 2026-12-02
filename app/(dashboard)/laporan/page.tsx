"use client"

import { useState } from "react"
import { formatRupiah, cn } from "@/lib/utils"
import { Card, CardContent } from "@/components/ui/card"
import {
  FileSpreadsheet,
  FileText,
  ArrowDownToLine,
  ArrowUpFromLine,
  Wallet,
  PieChart,
  ShieldAlert,
} from "lucide-react"
import * as XLSX from "xlsx"
import jsPDF from "jspdf"
import autoTable from "jspdf-autotable"
import { toast } from "sonner"
import { useAuthStore } from "@/store/authStore"
import { useMemberStore } from "@/store/memberStore"
import { useLoanStore } from "@/store/loanStore"
import { useSettingsStore } from "@/store/settingsStore"
import { useTransactionStore } from "@/store/transactionStore"

const BULAN_NAMES = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "Nopember",
  "Desember",
]

export default function LaporanPage() {
  const { user } = useAuthStore()
  const [isExportingPDF, setIsExportingPDF] = useState(false)
  const [isMassShuMode, setIsMassShuMode] = useState(false)
  const [massShuForm, setMassShuForm] = useState({ dicairkan: 0 })
  const [activeTab, setActiveTab] = useState<"peminjam" | "tabungan" | "rugilaba" | "keuangan">(
    "peminjam"
  )

  const { members, distributeMassShu } = useMemberStore()
  const { loans } = useLoanStore()
  const { transactions } = useTransactionStore()
  const {
    companyName,
    companyLogo,
    simpananWajibBulanan,
    bungaPinjaman,
    saldoAwalSistem,
    modalPerusahaan,
    historicalLaba,
  } = useSettingsStore()

  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth())
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())

  const activeLoans = loans.filter((l) => l.status === "Approved")
  const currentMonthStr = new Date(selectedYear, selectedMonth, 1).toLocaleDateString("id-ID", {
    month: "long",
    year: "numeric",
  })
  const currentDateStr = new Date().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  })

  const startOfMonth = new Date(selectedYear, selectedMonth, 1)
  const endOfMonth = new Date(selectedYear, selectedMonth + 1, 0, 23, 59, 59)

  const selectedTransactions = transactions.filter((t) => {
    const d = new Date(t.created_at)
    return d >= startOfMonth && d <= endOfMonth
  })

  const pastTransactions = transactions.filter((t) => new Date(t.created_at) < startOfMonth)

  const isOutflowType = (tipe: string) =>
    tipe === "PENCAIRAN_PINJAMAN" || tipe === "PENCAIRAN_SHU" || tipe === "PENGELUARAN_OPERASIONAL"

  const totalPemasukanLalu = pastTransactions
    .filter((t) => !isOutflowType(t.tipe))
    .reduce((a, b) => a + b.nominal, 0)
  const totalPengeluaranLalu = pastTransactions
    .filter((t) => isOutflowType(t.tipe))
    .reduce((a, b) => a + b.nominal, 0)
  const totalSisaSaldoAwal = saldoAwalSistem + totalPemasukanLalu - totalPengeluaranLalu

  // 1. Daftar Peminjam (Live Preview HRD)
  const daftarPeminjam = members
    .filter((m) => m.status === "Aktif")
    .map((member) => {
      const loan = activeLoans.find((l) => l.member_id === member.id || l.nama === member.nama)
      if (!loan) {
        return {
          nama: member.nama,
          dept: member.departemen || "-",
          iuran: simpananWajibBulanan,
          potonganPinjaman: 0,
          totalPotongan: simpananWajibBulanan,
          potonganKe: "-",
          sisaHutang: 0,
        }
      }

      const pokokPerBulan = loan.nominal / loan.tenor
      const appliedBungaRate =
        loan.bunga_rate !== null && loan.bunga_rate !== undefined ? loan.bunga_rate : bungaPinjaman
      const bungaPerBulan = loan.nominal * (appliedBungaRate / 100)
      const potonganPinjaman = pokokPerBulan + bungaPerBulan

      return {
        nama: member.nama,
        dept: member.departemen || "-",
        iuran: simpananWajibBulanan,
        potonganPinjaman,
        totalPotongan: simpananWajibBulanan + potonganPinjaman,
        potonganKe: `KE ${loan.cicilan_ke + 1}`,
        sisaHutang: pokokPerBulan * (loan.tenor - loan.cicilan_ke),
      }
    })

  const totalIuranPeminjam = daftarPeminjam.reduce((a, b) => a + b.iuran, 0)
  const totalPotonganPinjaman = daftarPeminjam.reduce((a, b) => a + b.potonganPinjaman, 0)
  const totalSemuaPotongan = daftarPeminjam.reduce((a, b) => a + b.totalPotongan, 0)
  const totalSisaHutang = daftarPeminjam.reduce((a, b) => a + b.sisaHutang, 0)

  // 2. Tabungan & SHU
  const totalSaldoPokok = members.reduce((a, b) => a + b.saldo_pokok, 0)
  const totalSaldoWajib = members.reduce((a, b) => a + b.saldo_wajib, 0)
  const totalSaldoSHU = members.reduce((a, b) => a + (b.saldo_shu || 0), 0)
  const totalSaldoKeseluruhan = totalSaldoPokok + totalSaldoWajib + totalSaldoSHU

  // 3. Rugi Laba
  const totalPendapatanBungaBulanIni = activeLoans.reduce(
    (a, l) =>
      a +
      l.nominal *
        (((l.bunga_rate !== null && l.bunga_rate !== undefined ? l.bunga_rate : bungaPinjaman) || 0) /
          100),
    0
  )

  const totalLabaTahunan = BULAN_NAMES.reduce((acc, bulan) => {
    const key = `${selectedYear}-${bulan}`
    return acc + (historicalLaba?.[key] || 0)
  }, 0)

  const jasaPengurus = totalLabaTahunan * 0.05
  const shuBersih = totalLabaTahunan * 0.95
  const activeMembersCount = members.filter((m) => m.status === "Aktif").length
  const shuPerActiveMember = activeMembersCount > 0 ? shuBersih / activeMembersCount : 0

  // 4. Arus Kas Historis
  const pemasukanIuranWajib = selectedTransactions
    .filter((t) => t.tipe === "SIMPANAN_WAJIB")
    .reduce((a, b) => a + b.nominal, 0)

  const pemasukanPokokPinjaman = selectedTransactions
    .filter((t) => t.tipe === "CICILAN_PINJAMAN")
    .map((t) => {
      const name = t.keterangan.replace("Cicilan Pokok ", "")
      return {
        nama: name,
        dept: members.find((m) => m.id === t.member_id || m.nama === name)?.departemen || "-",
        nominal: t.nominal,
      }
    })
  const totalPemasukanPokok = pemasukanPokokPinjaman.reduce((a, b) => a + b.nominal, 0)

  const groupedBunga = selectedTransactions
    .filter((t) => t.tipe === "PENDAPATAN_BUNGA")
    .reduce((acc, t) => {
      const match = t.keterangan.match(/Rate:\s*(\d+(\.\d+)?)/)
      const rate = match && match[1] ? Number(match[1]) : 0
      acc[rate] = (acc[rate] || 0) + t.nominal
      return acc
    }, {} as Record<number, number>)
  const totalPendapatanBungaTrans = Object.values(groupedBunga).reduce((a, b) => a + b, 0)

  const pemasukanPelunasanPinjaman = selectedTransactions
    .filter((t) => t.tipe === "PELUNASAN_PINJAMAN")
    .map((t) => ({
      nama: t.keterangan
        .replace("Pelunasan Konpensasi ", "")
        .replace("Pelunasan Tunai Dipercepat ", ""),
      nominal: t.nominal,
    }))
  const totalPemasukanPelunasan = pemasukanPelunasanPinjaman.reduce((a, b) => a + b.nominal, 0)

  const totalPemasukan =
    pemasukanIuranWajib +
    totalPemasukanPokok +
    totalPendapatanBungaTrans +
    totalPemasukanPelunasan +
    totalSisaSaldoAwal

  const pengeluaranPinjaman = selectedTransactions
    .filter((t) => t.tipe === "PENCAIRAN_PINJAMAN")
    .map((t) => ({ nama: t.keterangan.replace("Pencairan Dana ", ""), nominal: t.nominal }))

  const pengeluaranSHU = selectedTransactions
    .filter((t) => t.tipe === "PENCAIRAN_SHU")
    .map((t) => ({ nama: t.keterangan.replace("Pencairan Tunai SHU ", ""), nominal: t.nominal }))

  const pengeluaranOps = selectedTransactions
    .filter((t) => t.tipe === "PENGELUARAN_OPERASIONAL")
    .map((t) => ({ nama: t.keterangan, nominal: t.nominal }))

  const totalPengeluaran =
    pengeluaranPinjaman.reduce((a, b) => a + b.nominal, 0) +
    pengeluaranSHU.reduce((a, b) => a + b.nominal, 0) +
    pengeluaranOps.reduce((a, b) => a + b.nominal, 0)

  const saldoAkhir = totalPemasukan - totalPengeluaran

  const handleExportExcel = () => {
    const wb = XLSX.utils.book_new()

    const ws1Data = daftarPeminjam.map((r, i) => ({
      NO: i + 1,
      NAMA: r.nama,
      DEPT: r.dept,
      [`IURAN ${currentMonthStr.toUpperCase()}`]: r.iuran,
      "POTONGAN PINJAMAN": r.potonganPinjaman,
      "TOTAL POTONGAN": r.totalPotongan,
      "POTONGAN KE": r.potonganKe,
      "SISA HUTANG": r.sisaHutang,
    }))
    ws1Data.push({
      NO: "" as unknown as number,
      NAMA: "",
      DEPT: "Total",
      [`IURAN ${currentMonthStr.toUpperCase()}`]: totalIuranPeminjam,
      "POTONGAN PINJAMAN": totalPotonganPinjaman,
      "TOTAL POTONGAN": totalSemuaPotongan,
      "POTONGAN KE": "",
      "SISA HUTANG": totalSisaHutang,
    })
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(ws1Data), "Daftar Peminjam")

    const ws2Data = members.map((m, i) => {
      const estimasiSHU = m.status === "Aktif" ? shuPerActiveMember : 0
      return {
        NO: i + 1,
        NAMA: m.nama,
        DEPT: m.departemen,
        "SIMPANAN WAJIB": m.saldo_pokok + m.saldo_wajib,
        "SHU LAMA": m.saldo_shu || 0,
        "EST. SHU BARU": estimasiSHU,
        "TOTAL SHU": (m.saldo_shu || 0) + estimasiSHU,
        "TOTAL ASET": m.saldo_pokok + m.saldo_wajib + (m.saldo_shu || 0) + estimasiSHU,
      }
    })
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(ws2Data), "Simpanan & SHU")

    const ws3Data = BULAN_NAMES.map((bulan) => ({
      Bulan: bulan,
      "Pendapatan Bunga Pinjaman": historicalLaba?.[`${selectedYear}-${bulan}`] || 0,
    }))
    ws3Data.push({ Bulan: "Jumlah Pendapatan Bunga", "Pendapatan Bunga Pinjaman": totalLabaTahunan })
    ws3Data.push({ Bulan: "Jasa Pengurus (5%)", "Pendapatan Bunga Pinjaman": -jasaPengurus })
    ws3Data.push({ Bulan: "SHU Bersih Koperasi (95%)", "Pendapatan Bunga Pinjaman": shuBersih })
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(ws3Data), "Rugi Laba")

    XLSX.writeFile(wb, `Laporan_${companyName.replace(/\s+/g, "_")}.xlsx`)
    toast.success("Excel berhasil diunduh! File laporan koperasi siap digunakan HRD.")
  }

  const handleExportPDF = () => {
    setIsExportingPDF(true)
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.src = companyLogo || "/Logo.png"

    const generatePDF = (hasLogo = false) => {
      const doc = new jsPDF()
      let textStartX = 14
      if (hasLogo && img.width > 0 && img.height > 0) {
        try {
          const imgRatio = img.width / img.height
          const targetHeight = 16
          const targetWidth = targetHeight * imgRatio
          doc.addImage(img, "PNG", 14, 12, targetWidth, targetHeight)
          textStartX = 14 + targetWidth + 4
        } catch {
          // Ignore cross-origin logo image draw error in fallback
        }
      }

      doc.setFontSize(16)
      doc.setFont("helvetica", "bold")
      doc.text(companyName || "Koperasi Karyawan", textStartX, 22)
      doc.setFontSize(11)
      doc.setFont("helvetica", "normal")

      if (activeTab === "peminjam") {
        doc.text(`DAFTAR PEMINJAM - PERIODE ${currentMonthStr.toUpperCase()}`, 14, 34)
        autoTable(doc, {
          startY: 42,
          head: [["NO", "NAMA", "DEPT", "IURAN", "POTONGAN PINJ.", "TOTAL POTONGAN", "KE-", "SISA HUTANG"]],
          body: [
            ...daftarPeminjam.map((r, i) => [
              i + 1,
              r.nama,
              r.dept,
              formatRupiah(r.iuran),
              formatRupiah(r.potonganPinjaman),
              formatRupiah(r.totalPotongan),
              r.potonganKe,
              formatRupiah(r.sisaHutang),
            ]),
            [
              "",
              "",
              "TOTAL",
              formatRupiah(totalIuranPeminjam),
              formatRupiah(totalPotonganPinjaman),
              formatRupiah(totalSemuaPotongan),
              "",
              formatRupiah(totalSisaHutang),
            ],
          ],
          theme: "grid",
        })
        doc.save("Daftar_Peminjam.pdf")
      } else if (activeTab === "tabungan") {
        doc.text(`DATA SIMPANAN WAJIB & SHU - PERIODE ${selectedYear}`, 14, 34)
        autoTable(doc, {
          startY: 42,
          head: [["NO", "NAMA", "DEPT", "SIMPANAN WAJIB", "SHU LAMA", "EST. SHU", "TOTAL SHU", "TOTAL ASET"]],
          body: [
            ...members.map((m, i) => {
              const est = m.status === "Aktif" ? shuPerActiveMember : 0
              const tab = m.saldo_pokok + m.saldo_wajib
              return [
                i + 1,
                m.nama,
                m.departemen || "-",
                formatRupiah(tab),
                formatRupiah(m.saldo_shu || 0),
                formatRupiah(est),
                formatRupiah((m.saldo_shu || 0) + est),
                formatRupiah(tab + (m.saldo_shu || 0) + est),
              ]
            }),
          ],
          theme: "grid",
          styles: { fontSize: 8 },
        })
        doc.save("Data_Simpanan_SHU.pdf")
      } else if (activeTab === "rugilaba") {
        doc.text(`LAPORAN RUGI - LABA (${selectedYear})`, 14, 34)
        autoTable(doc, {
          startY: 42,
          head: [["Bulan", "Pendapatan Bunga Pinjaman"]],
          body: [
            ...BULAN_NAMES.map((bulan) => [
              bulan,
              formatRupiah(historicalLaba?.[`${selectedYear}-${bulan}`] || 0),
            ]),
            ["Jumlah Pendapatan Bunga", formatRupiah(totalLabaTahunan)],
            ["Dikurangi: Jasa Pengurus (5%)", `-${formatRupiah(jasaPengurus)}`],
            ["SHU Bersih Koperasi (95%)", formatRupiah(shuBersih)],
          ],
          theme: "grid",
        })
        doc.save("Laporan_Rugi_Laba.pdf")
      } else {
        doc.text(`LAPORAN KEUANGAN KOPERASI PER ${currentDateStr}`, 14, 34)
        const bodyData: unknown[] = [
          [{ content: "I Pemasukan", colSpan: 3, styles: { fontStyle: "bold", fillColor: [209, 250, 229] } }],
          ["", `1 Iuran Wajib Anggota ${currentMonthStr}`, formatRupiah(pemasukanIuranWajib)],
          ["", "2 Iuran Pokok Pinjaman", formatRupiah(totalPemasukanPokok)],
          ["", "3 Pendapatan Bunga", formatRupiah(totalPendapatanBungaTrans)],
          ["", "4 Sisa Saldo Bulan Lalu", formatRupiah(totalSisaSaldoAwal)],
          ["", { content: "Total Pemasukan", styles: { fontStyle: "bold" } }, formatRupiah(totalPemasukan)],
          [{ content: "II Pengeluaran", colSpan: 3, styles: { fontStyle: "bold", fillColor: [255, 228, 230] } }],
          ["", "Total Pengeluaran Kas", formatRupiah(totalPengeluaran)],
          [{ content: `Saldo Akhir per ${currentDateStr}`, colSpan: 2, styles: { fontStyle: "bold" } }, formatRupiah(saldoAkhir)],
        ]
        autoTable(doc, { startY: 42, body: bodyData as never, theme: "plain" })
        doc.save("Laporan_Keuangan.pdf")
      }

      setIsExportingPDF(false)
      toast.success("PDF berhasil dicetak! File laporan resmi telah siap.")
    }

    img.onload = () => generatePDF(true)
    img.onerror = () => generatePDF(false)
  }

  if (user?.role === "member") {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] p-8 text-center space-y-3">
        <div className="h-12 w-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
          <ShieldAlert size={24} />
        </div>
        <h2 className="text-lg font-bold text-slate-900">Akses Terbatas</h2>
        <p className="text-xs text-slate-500 max-w-md">
          Halaman Pusat Laporan &amp; Akuntansi hanya dapat diakses oleh Pengelola / Admin Koperasi atau HRD.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500 relative">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Pusat Laporan & Akuntansi
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Laporan komprehensif standar akuntansi cash-basis untuk <strong>{companyName}</strong>.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleExportExcel}
            className="bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 px-4 py-2 rounded-lg text-xs font-semibold shadow-sm flex items-center gap-2"
          >
            <FileSpreadsheet size={16} className="text-emerald-600" /> Excel
          </button>
          <button
            onClick={handleExportPDF}
            disabled={isExportingPDF}
            className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-lg text-xs font-semibold shadow-sm flex items-center gap-2"
          >
            <FileText size={16} /> {isExportingPDF ? "Mencetak..." : "Export PDF"}
          </button>
        </div>
      </div>

      <div className="flex gap-3 bg-white p-3 rounded-xl border border-slate-200/60 shadow-sm w-fit">
        <div className="space-y-1">
          <label className="text-[10px] font-bold text-slate-500 uppercase">Bulan</label>
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(Number(e.target.value))}
            className="block text-sm font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-md px-3 py-1.5"
          >
            {BULAN_NAMES.map((m, i) => (
              <option key={m} value={i}>
                {m}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-[10px] font-bold text-slate-500 uppercase">Tahun</label>
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="block text-sm font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-md px-3 py-1.5"
          >
            {[2024, 2025, 2026, 2027, 2028, 2029, 2030].map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-white/60 p-1.5 rounded-xl inline-flex flex-wrap gap-1 border border-slate-200/60 shadow-sm">
        {[
          { id: "peminjam", label: "Daftar Potongan HRD" },
          { id: "tabungan", label: "Simpanan Wajib & SHU" },
          { id: "rugilaba", label: "Rugi - Laba" },
          { id: "keuangan", label: "Laporan Keuangan" },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as typeof activeTab)}
            className={cn(
              "px-4 py-2 rounded-lg text-xs font-bold transition-all",
              activeTab === tab.id ? "bg-slate-900 text-white shadow-md" : "text-slate-500 hover:bg-slate-100"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <Card className="shadow-sm border-slate-200/60 overflow-hidden">
        <CardContent className="p-0">
          {activeTab === "peminjam" && (
            <div className="overflow-x-auto p-4">
              <div className="mb-4">
                <h3 className="font-bold text-slate-800">Preview Potongan HRD Bulan Depan</h3>
                <p className="text-xs text-slate-500">
                  Data <span className="font-bold text-emerald-600">LIVE (Saat Ini)</span> untuk panduan pemotongan gaji HRD.
                </p>
              </div>
              <table className="w-full text-xs text-left border-collapse">
                <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 border-r border-slate-200 text-center">NO</th>
                    <th className="px-4 py-3 border-r border-slate-200">NAMA</th>
                    <th className="px-4 py-3 border-r border-slate-200">DEPT</th>
                    <th className="px-4 py-3 border-r border-slate-200 text-right">IURAN</th>
                    <th className="px-4 py-3 border-r border-slate-200 text-right">POTONGAN PINJAMAN</th>
                    <th className="px-4 py-3 border-r border-slate-200 text-right">TOTAL POTONGAN</th>
                    <th className="px-4 py-3 border-r border-slate-200 text-center">POTONGAN KE</th>
                    <th className="px-4 py-3 text-right">SISA HUTANG</th>
                  </tr>
                </thead>
                <tbody className="bg-white">
                  {daftarPeminjam.map((r, i) => (
                    <tr key={i} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="px-4 py-2.5 border-r border-slate-200 text-center">{i + 1}</td>
                      <td className="px-4 py-2.5 border-r border-slate-200 font-medium">{r.nama}</td>
                      <td className="px-4 py-2.5 border-r border-slate-200">{r.dept}</td>
                      <td className="px-4 py-2.5 border-r border-slate-200 text-right">{formatRupiah(r.iuran)}</td>
                      <td className="px-4 py-2.5 border-r border-slate-200 text-right">{formatRupiah(r.potonganPinjaman)}</td>
                      <td className="px-4 py-2.5 border-r border-slate-200 text-right font-semibold">{formatRupiah(r.totalPotongan)}</td>
                      <td className="px-4 py-2.5 border-r border-slate-200 text-center text-slate-500">{r.potonganKe}</td>
                      <td className="px-4 py-2.5 text-right font-bold text-rose-600">{r.sisaHutang > 0 ? formatRupiah(r.sisaHutang) : "-"}</td>
                    </tr>
                  ))}
                  {daftarPeminjam.length > 0 && (
                    <tr className="bg-slate-100 border-t-2 border-slate-300 font-bold text-slate-800">
                      <td colSpan={3} className="px-4 py-3 border-r border-slate-300 text-center">Total</td>
                      <td className="px-4 py-3 border-r border-slate-300 text-right">{formatRupiah(totalIuranPeminjam)}</td>
                      <td className="px-4 py-3 border-r border-slate-300 text-right">{formatRupiah(totalPotonganPinjaman)}</td>
                      <td className="px-4 py-3 border-r border-slate-300 text-right text-emerald-700">{formatRupiah(totalSemuaPotongan)}</td>
                      <td className="px-4 py-3 border-r border-slate-300" />
                      <td className="px-4 py-3 text-right text-rose-700">{formatRupiah(totalSisaHutang)}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === "tabungan" && (
            <div className="overflow-x-auto p-4 md:p-5 bg-slate-50/50">
              <div className="mb-5 bg-white border border-emerald-100 shadow-sm rounded-xl p-4 flex flex-col md:flex-row justify-between items-center gap-4">
                <div>
                  <h3 className="font-bold text-emerald-900 flex items-center gap-2 text-sm">
                    <PieChart size={16} className="text-emerald-600" /> Informasi Pembagian SHU ({selectedYear})
                  </h3>
                  <p className="text-[11px] mt-1 text-slate-500">
                    Jasa pengurus 5%, SHU bersih 95% dibagikan kepada anggota.
                  </p>
                </div>
                <div className="flex gap-2">
                  <div className="bg-slate-50 px-4 py-2 rounded-lg border border-slate-200 text-center">
                    <div className="text-[9px] font-bold uppercase text-slate-500">Est. Bunga Bln Ini</div>
                    <div className="text-xs font-bold">{formatRupiah(totalPendapatanBungaBulanIni)}</div>
                  </div>
                  <div className="bg-amber-50 px-4 py-2 rounded-lg border border-amber-200 text-center">
                    <div className="text-[9px] font-bold uppercase text-amber-700">Jasa Pengurus (5%)</div>
                    <div className="text-xs font-bold text-amber-700">-{formatRupiah(jasaPengurus)}</div>
                  </div>
                  <div className="bg-emerald-600 px-4 py-2 rounded-lg text-center text-white">
                    <div className="text-[9px] font-bold uppercase text-emerald-100">SHU Bersih (95%)</div>
                    <div className="text-xs font-bold mb-1">{formatRupiah(shuBersih)}</div>
                    <button
                      onClick={() => {
                        const defaultCair =
                          activeMembersCount > 0
                            ? Math.floor(shuPerActiveMember / 50000) * 50000
                            : 0
                        setMassShuForm({ dicairkan: defaultCair })
                        setIsMassShuMode(true)
                      }}
                      className="text-[10px] bg-white/20 hover:bg-white/30 px-2 py-0.5 rounded font-semibold"
                    >
                      Bagikan Masal
                    </button>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                <table className="w-full text-xs text-left border-collapse">
                  <thead className="bg-slate-50 text-slate-700 font-bold uppercase border-b border-slate-200">
                    <tr>
                      <th className="px-3 py-2.5 border-r text-center">No</th>
                      <th className="px-3 py-2.5 border-r">Nama Anggota</th>
                      <th className="px-3 py-2.5 border-r">Dept</th>
                      <th className="px-3 py-2.5 border-r text-right">Simpanan Wajib</th>
                      <th className="px-3 py-2.5 border-r text-right">SHU Lama</th>
                      <th className="px-3 py-2.5 border-r text-right">Est. SHU Baru</th>
                      <th className="px-3 py-2.5 text-right">Total Aset</th>
                    </tr>
                  </thead>
                  <tbody>
                    {members.map((m, i) => {
                      const est = m.status === "Aktif" ? shuPerActiveMember : 0
                      const tab = m.saldo_pokok + m.saldo_wajib
                      return (
                        <tr key={m.id} className="border-b border-slate-100">
                          <td className="px-3 py-2 border-r text-center">{i + 1}</td>
                          <td className="px-3 py-2 border-r font-semibold">{m.nama}</td>
                          <td className="px-3 py-2 border-r">{m.departemen}</td>
                          <td className="px-3 py-2 border-r text-right">{formatRupiah(tab)}</td>
                          <td className="px-3 py-2 border-r text-right">{formatRupiah(m.saldo_shu || 0)}</td>
                          <td className="px-3 py-2 border-r text-right text-blue-600">{formatRupiah(est)}</td>
                          <td className="px-3 py-2 text-right font-bold text-emerald-700">
                            {formatRupiah(tab + (m.saldo_shu || 0) + est)}
                          </td>
                        </tr>
                      )
                    })}
                    {members.length > 0 && (
                      <tr className="bg-emerald-600 text-white font-black">
                        <td colSpan={6} className="px-4 py-3 text-center uppercase">
                          Grand Total Aset Koperasi (+ Modal Perusahaan {formatRupiah(modalPerusahaan || 0)})
                        </td>
                        <td className="px-3 py-3 text-right">
                          {formatRupiah(totalSaldoKeseluruhan + shuBersih + (modalPerusahaan || 0))}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === "rugilaba" && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead className="bg-slate-50 text-slate-700 text-xs font-bold border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-3 border-r w-1/2 text-center">Bulan</th>
                    <th className="px-6 py-3 text-center">Pendapatan Bunga Pinjaman</th>
                  </tr>
                </thead>
                <tbody className="bg-white text-center">
                  {BULAN_NAMES.map((bulan) => (
                    <tr key={bulan} className="border-b border-slate-100">
                      <td className="px-6 py-2.5 border-r font-medium">{bulan}</td>
                      <td className="px-6 py-2.5 text-slate-700">
                        {formatRupiah(historicalLaba?.[`${selectedYear}-${bulan}`] || 0)}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50 font-bold">
                    <td className="px-6 py-3 border-r">Jumlah Pendapatan Bunga</td>
                    <td className="px-6 py-3 text-emerald-600">{formatRupiah(totalLabaTahunan)}</td>
                  </tr>
                  <tr className="bg-amber-50/40">
                    <td className="px-6 py-3 border-r text-amber-800 font-medium">Jasa Pengurus (5%)</td>
                    <td className="px-6 py-3 text-amber-700 font-semibold">-{formatRupiah(jasaPengurus)}</td>
                  </tr>
                  <tr className="bg-emerald-50 font-bold">
                    <td className="px-6 py-3 border-r">SHU Bersih Koperasi (95%)</td>
                    <td className="px-6 py-3 text-emerald-700">{formatRupiah(shuBersih)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {activeTab === "keuangan" && (
            <div className="p-4 md:p-5 bg-slate-50/50 space-y-4 max-w-5xl mx-auto">
              <div className="bg-white rounded-xl border border-emerald-100 overflow-hidden">
                <div className="bg-emerald-50/50 px-5 py-3 border-b border-emerald-100 flex items-center gap-2 font-bold text-emerald-950">
                  <ArrowDownToLine size={18} className="text-emerald-600" /> I. Pemasukan Kas
                </div>
                <div className="p-5 space-y-3 text-xs">
                  <div className="flex justify-between">
                    <span>1. Iuran Wajib Anggota ({currentMonthStr})</span>
                    <span className="font-bold">{formatRupiah(pemasukanIuranWajib)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>2. Iuran Pokok Pinjaman ({pemasukanPokokPinjaman.length} transaksi)</span>
                    <span className="font-bold">{formatRupiah(totalPemasukanPokok)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>3. Pendapatan Bunga</span>
                    <span className="font-bold text-amber-700">{formatRupiah(totalPendapatanBungaTrans)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>4. Pelunasan Pinjaman</span>
                    <span className="font-bold text-blue-700">{formatRupiah(totalPemasukanPelunasan)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>5. Sisa Saldo Bulan Lalu</span>
                    <span className="font-bold">{formatRupiah(totalSisaSaldoAwal)}</span>
                  </div>
                  <div className="flex justify-between pt-3 border-t border-emerald-100 text-sm font-black text-emerald-700">
                    <span>Total Pemasukan</span>
                    <span>{formatRupiah(totalPemasukan)}</span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-rose-100 overflow-hidden">
                <div className="bg-rose-50/50 px-5 py-3 border-b border-rose-100 flex items-center gap-2 font-bold text-rose-950">
                  <ArrowUpFromLine size={18} className="text-rose-600" /> II. Pengeluaran Kas
                </div>
                <div className="p-5 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span>Pencairan Pinjaman ({pengeluaranPinjaman.length} transaksi)</span>
                    <span className="font-bold text-rose-600">
                      {formatRupiah(pengeluaranPinjaman.reduce((a, b) => a + b.nominal, 0))}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Pencairan Tunai SHU ({pengeluaranSHU.length} transaksi)</span>
                    <span className="font-bold text-rose-600">
                      {formatRupiah(pengeluaranSHU.reduce((a, b) => a + b.nominal, 0))}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Pengeluaran Operasional ({pengeluaranOps.length} item)</span>
                    <span className="font-bold text-rose-600">
                      {formatRupiah(pengeluaranOps.reduce((a, b) => a + b.nominal, 0))}
                    </span>
                  </div>
                  <div className="flex justify-between pt-3 border-t border-rose-100 text-sm font-black text-rose-700">
                    <span>Total Pengeluaran</span>
                    <span>{formatRupiah(totalPengeluaran)}</span>
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-slate-900 text-white p-5 flex items-center justify-between">
                <div>
                  <div className="text-[10px] font-bold uppercase text-emerald-400">Saldo Akhir Kas</div>
                  <div className="text-xs text-slate-400">Per {currentDateStr}</div>
                </div>
                <div className="text-2xl font-black text-emerald-400 flex items-center gap-2">
                  <Wallet size={22} /> {formatRupiah(saldoAkhir)}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {isMassShuMode && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-emerald-50/50">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Pembagian SHU Masal</h2>
                <p className="text-[10px] text-slate-500">Untuk {activeMembersCount} anggota aktif</p>
              </div>
              <button onClick={() => setIsMassShuMode(false)} className="text-slate-400 p-1">
                ✕
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault()
                if (activeMembersCount === 0) {
                  toast.error("Tidak ada anggota berstatus Aktif untuk menerima SHU.")
                  return
                }
                const res = await distributeMassShu(massShuForm.dicairkan * activeMembersCount)
                if (!res.success) {
                  toast.error(res.error || "Gagal membagikan SHU massal.")
                  return
                }
                setIsMassShuMode(false)
                toast.success(`SHU berhasil dibagikan untuk ${activeMembersCount} anggota aktif!`)
              }}
            >
              <div className="p-5 space-y-4 text-xs">
                <div className="flex justify-between border-b pb-2">
                  <span>Hak SHU Per Anggota Aktif:</span>
                  <span className="font-bold">{formatRupiah(shuPerActiveMember)}</span>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold uppercase">
                    Dicairkan Tunai (Per Anggota)
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    max={shuPerActiveMember}
                    value={massShuForm.dicairkan || ""}
                    onChange={(e) => setMassShuForm({ dicairkan: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-rose-200 bg-rose-50 rounded-md text-sm"
                  />
                </div>
              </div>
              <div className="p-4 border-t bg-slate-50 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsMassShuMode(false)}
                  className="px-3 py-1.5 rounded-md text-xs font-semibold text-slate-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-md text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700"
                >
                  Proses Semua Anggota
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
