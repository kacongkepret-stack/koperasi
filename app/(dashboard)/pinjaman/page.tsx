"use client"

import { useState } from "react"
import { toast } from "sonner"
import { useLoanStore, type Loan } from "@/store/loanStore"
import { useAuthStore } from "@/store/authStore"
import { useMemberStore } from "@/store/memberStore"
import { formatRupiah, cn } from "@/lib/utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Plus, X, Search, FileText, Trash2, Info } from "lucide-react"
import { useSettingsStore } from "@/store/settingsStore"
import { useConfirm } from "@/components/providers/ConfirmDialogProvider"
import jsPDF from "jspdf"

export default function PinjamanPage() {
  const confirmDialog = useConfirm()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isMigrationMode, setIsMigrationMode] = useState(false)
  const [migratedCicilanKe, setMigratedCicilanKe] = useState(1)
  const [isZeroInterest, setIsZeroInterest] = useState(false)
  const [detailLoan, setDetailLoan] = useState<Loan | null>(null)

  const [konpensasiDialog, setKonpensasiDialog] = useState<{
    isOpen: boolean
    newLoan: Loan
    oldLoan: Loan
  } | null>(null)
  const [pelunasanDialog, setPelunasanDialog] = useState<{
    isOpen: boolean
    loan: Loan
  } | null>(null)

  const { bungaPinjaman, companyName } = useSettingsStore()
  const {
    amount,
    tenure,
    setAmount,
    setTenure,
    loans,
    addLoan,
    addMigratedLoan,
    updateLoanStatus,
    approveWithKonpensasi,
    payoffEarly,
    deleteLoan,
  } = useLoanStore()
  const { user } = useAuthStore()
  const { members } = useMemberStore()

  const [searchTerm, setSearchTerm] = useState("")
  const [selectedMemberId, setSelectedMemberId] = useState("")
  const [activeTab, setActiveTab] = useState<"active" | "pending" | "history">("active")

  const handleSubmitLoan = async () => {
    let loanName = user?.nama || "Member"
    let memberId = user?.memberId || ""

    if (user?.role === "admin") {
      const selected = members.find((m) => m.id === selectedMemberId)
      if (!selected) {
        toast.error("Pilih anggota terlebih dahulu!")
        return
      }
      loanName = selected.nama
      memberId = selected.id
    } else if (!memberId) {
      const me = members.find((m) => m.id === user?.memberId || (Boolean(user?.nik) && m.nik === user?.nik))
      if (me) memberId = me.id
    }

    if (!memberId) {
      toast.error("Profil anggota Anda tidak ditemukan pada properti ini.")
      return
    }

    const bungaRate = isZeroInterest ? 0 : null
    const res = isMigrationMode
      ? await addMigratedLoan(memberId, loanName, amount, migratedCicilanKe, bungaRate)
      : await addLoan(memberId, loanName, amount, bungaRate)

    if (!res.success) {
      toast.error(res.error || "Gagal mengajukan pinjaman.")
      return
    }

    toast.success(
      isMigrationMode ? "Pinjaman berjalan berhasil dimigrasikan!" : "Pengajuan pinjaman dikirim!"
    )
    setIsModalOpen(false)
    setIsMigrationMode(false)
    setIsZeroInterest(false)
    setMigratedCicilanKe(1)
  }

  const filteredLoans = loans.filter((l) => {
    if (user?.role === "member") {
      const myMember = members.find(
        (m) => m.id === user.memberId || (Boolean(user.nik) && m.nik === user.nik)
      )
      if (myMember && l.member_id !== myMember.id) return false
      if (!myMember && l.nama !== user.nama) return false
    }

    if (
      searchTerm &&
      !l.nama.toLowerCase().includes(searchTerm.toLowerCase()) &&
      !l.id.toLowerCase().includes(searchTerm.toLowerCase())
    ) {
      return false
    }

    if (user?.role === "admin") {
      if (activeTab === "pending" && l.status !== "Pending") return false
      if (activeTab === "active" && l.status !== "Approved") return false
      if (activeTab === "history" && l.status !== "Lunas" && l.status !== "Rejected") return false
    }

    return true
  })

  const handleApproveClick = async (loan: Loan) => {
    const oldLoan = loans.find((l) => l.member_id === loan.member_id && l.status === "Approved")
    if (oldLoan) {
      setKonpensasiDialog({ isOpen: true, newLoan: loan, oldLoan })
    } else {
      const res = await updateLoanStatus(loan.id, "Approved")
      if (!res.success) toast.error(res.error || "Gagal menyetujui pinjaman.")
      else toast.success(`Pinjaman ${loan.nama} disetujui!`)
    }
  }

  const getEffectiveRate = (loan: Loan) =>
    loan.bunga_rate !== null && loan.bunga_rate !== undefined ? loan.bunga_rate : bungaPinjaman

  const executeKonpensasi = async () => {
    if (!konpensasiDialog) return
    const { newLoan, oldLoan } = konpensasiDialog

    const rate = getEffectiveRate(oldLoan)
    const pokokPerBulan = oldLoan.nominal / oldLoan.tenor
    const bungaPerBulan = oldLoan.nominal * (rate / 100)
    const sisaBulan = oldLoan.tenor - oldLoan.cicilan_ke
    const pelunasanAmount = (pokokPerBulan + bungaPerBulan) * sisaBulan
    const pencairanBersih = newLoan.nominal - pelunasanAmount

    const res = await approveWithKonpensasi(newLoan.id, oldLoan.id)
    if (!res.success) {
      toast.error(res.error || "Gagal memproses konpensasi.")
      return
    }

    printBuktiPencairan(newLoan, oldLoan, pelunasanAmount, pencairanBersih)
    toast.success(`Konpensasi pinjaman ${newLoan.nama} berhasil diproses!`)
    setKonpensasiDialog(null)
  }

  const executePelunasanTunai = async () => {
    if (!pelunasanDialog) return
    const { loan } = pelunasanDialog

    const rateBunga = getEffectiveRate(loan)
    const pokokPerBulan = loan.nominal / loan.tenor
    const bungaPerBulan = loan.nominal * (rateBunga / 100)
    const sisaBulan = loan.tenor - loan.cicilan_ke
    const sisaPokok = pokokPerBulan * sisaBulan
    const totalSisaBunga = bungaPerBulan * sisaBulan
    const totalBayar = sisaPokok + totalSisaBunga

    const res = await payoffEarly(loan.id)
    if (!res.success) {
      toast.error(res.error || "Gagal memproses pelunasan.")
      return
    }

    printBuktiPelunasanTunai(loan, sisaPokok, totalSisaBunga, totalBayar)
    toast.success(`Pinjaman ${loan.nama} berhasil dilunasi!`)
    setPelunasanDialog(null)
  }

  const printBuktiPencairan = (
    newLoan: Loan,
    oldLoan: Loan,
    pelunasanAmount: number,
    pencairanBersih: number
  ) => {
    const doc = new jsPDF({ format: "a5" })
    doc.setFontSize(14)
    doc.setFont("helvetica", "bold")
    doc.text(companyName || "Koperasi Karyawan", 14, 15)
    doc.setFontSize(10)
    doc.text("BUKTI PENCAIRAN PINJAMAN (KONPENSASI)", 14, 22)
    doc.setFont("helvetica", "normal")
    doc.line(14, 25, 134, 25)

    doc.setFontSize(9)
    doc.text(`Tanggal: ${new Date().toLocaleDateString("id-ID")}`, 14, 32)
    doc.text(`Nama Anggota: ${newLoan.nama}`, 14, 38)

    doc.setFont("helvetica", "bold")
    doc.text("Rincian Pencairan:", 14, 48)
    doc.setFont("helvetica", "normal")
    doc.text("Nominal Pinjaman Baru:", 14, 54)
    doc.text(formatRupiah(newLoan.nominal), 134, 54, { align: "right" })

    doc.text("Pelunasan Pinjaman Lama:", 14, 60)
    doc.text(`- ${formatRupiah(pelunasanAmount)}`, 134, 60, { align: "right" })

    doc.setFontSize(8)
    doc.setTextColor(100)
    doc.text(
      `(Sisa ${oldLoan.tenor - oldLoan.cicilan_ke}x angsuran dari ID: ${oldLoan.id.slice(0, 8)})`,
      14,
      65
    )
    doc.setTextColor(0)

    doc.line(14, 70, 134, 70)
    doc.setFontSize(10)
    doc.setFont("helvetica", "bold")
    doc.text("Dana Bersih Diterima Tunai:", 14, 76)
    doc.text(formatRupiah(pencairanBersih), 134, 76, { align: "right" })

    doc.setFont("helvetica", "normal")
    doc.setFontSize(9)
    doc.text("Tanda Terima,", 14, 100)
    doc.text("(..........................)", 14, 120)
    doc.text(newLoan.nama, 14, 125)
    doc.text("Kasir / Petugas Koperasi,", 134, 100, { align: "right" })
    doc.text("(..........................)", 134, 120, { align: "right" })
    doc.save(`Bukti_Pencairan_Konpensasi_${newLoan.nama}.pdf`)
  }

  const printBuktiPelunasanTunai = (
    loan: Loan,
    sisaPokok: number,
    sisaBunga: number,
    totalBayar: number
  ) => {
    const doc = new jsPDF({ format: "a5" })
    doc.setFontSize(14)
    doc.setFont("helvetica", "bold")
    doc.text(companyName || "Koperasi Karyawan", 14, 15)
    doc.setFontSize(10)
    doc.text("BUKTI PELUNASAN TUNAI (DIPERCEPAT)", 14, 22)
    doc.setFont("helvetica", "normal")
    doc.line(14, 25, 134, 25)

    doc.setFontSize(9)
    doc.text(`Tanggal: ${new Date().toLocaleDateString("id-ID")}`, 14, 32)
    doc.text(`Nama Anggota: ${loan.nama}`, 14, 38)
    doc.text(`ID Pinjaman: ${loan.id.slice(0, 8)}`, 14, 44)

    doc.setFont("helvetica", "bold")
    doc.text("Rincian Pelunasan:", 14, 54)
    doc.setFont("helvetica", "normal")
    doc.text("Sisa Pokok Pinjaman:", 14, 60)
    doc.text(formatRupiah(sisaPokok), 134, 60, { align: "right" })
    doc.text("Sisa Bunga Pinjaman:", 14, 66)
    doc.text(formatRupiah(sisaBunga), 134, 66, { align: "right" })

    doc.line(14, 71, 134, 71)
    doc.setFontSize(10)
    doc.setFont("helvetica", "bold")
    doc.text("Total Dibayar Tunai:", 14, 77)
    doc.text(formatRupiah(totalBayar), 134, 77, { align: "right" })

    doc.setFont("helvetica", "normal")
    doc.setFontSize(9)
    doc.text("Yang Menyerahkan,", 14, 100)
    doc.text("(..........................)", 14, 120)
    doc.text(loan.nama, 14, 125)
    doc.text("Penerima / Kasir,", 134, 100, { align: "right" })
    doc.text("(..........................)", 134, 120, { align: "right" })
    doc.save(`Bukti_Pelunasan_Tunai_${loan.nama}.pdf`)
  }

  return (
    <div className="space-y-4 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Pinjaman Karyawan</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Kelola pengajuan, persetujuan konpensasi, pelunasan tunai, dan riwayat pinjaman lunas.
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-2 rounded-md text-sm font-medium shadow-sm flex items-center gap-1.5"
        >
          <Plus size={16} /> Ajukan Pinjaman
        </button>
      </div>

      <Card className="shadow-sm border-slate-200/60 overflow-hidden flex flex-col h-[calc(100vh-12rem)]">
        {user?.role === "admin" && (
          <div className="bg-slate-50/50 border-b border-slate-100 flex gap-5 px-4 pt-3 overflow-x-auto">
            <button
              onClick={() => setActiveTab("active")}
              className={cn(
                "pb-2 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap",
                activeTab === "active"
                  ? "border-emerald-600 text-emerald-700"
                  : "border-transparent text-slate-500 hover:text-slate-700"
              )}
            >
              Pinjaman Aktif ({loans.filter((l) => l.status === "Approved").length})
            </button>
            <button
              onClick={() => setActiveTab("pending")}
              className={cn(
                "pb-2 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap",
                activeTab === "pending"
                  ? "border-amber-500 text-amber-700"
                  : "border-transparent text-slate-500 hover:text-slate-700"
              )}
            >
              Menunggu Persetujuan
              {loans.filter((l) => l.status === "Pending").length > 0 && (
                <span className="bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full text-[9px] font-bold">
                  {loans.filter((l) => l.status === "Pending").length}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab("history")}
              className={cn(
                "pb-2 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap",
                activeTab === "history"
                  ? "border-slate-900 text-slate-900"
                  : "border-transparent text-slate-500 hover:text-slate-700"
              )}
            >
              Riwayat Lunas / Ditolak (
              {loans.filter((l) => l.status === "Lunas" || l.status === "Rejected").length})
            </button>
          </div>
        )}

        <CardHeader className="border-b border-slate-100/50 bg-white py-3 flex flex-row items-center justify-between">
          <CardTitle className="text-sm font-semibold">
            {activeTab === "pending"
              ? "Daftar Pinjaman Pending"
              : activeTab === "history"
              ? "Riwayat Pinjaman Lunas & Ditolak"
              : "Daftar Pinjaman Aktif"}
          </CardTitle>
          {user?.role === "admin" && (
            <div className="relative w-full max-w-[200px]">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari ID / Nama..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 border border-slate-200 rounded-md text-xs bg-white"
              />
            </div>
          )}
        </CardHeader>

        <CardContent className="p-0 flex-1 overflow-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500 text-[10px] uppercase font-semibold sticky top-0 z-10 shadow-sm">
              <tr>
                <th className="px-4 py-3">ID Pinjaman</th>
                <th className="px-4 py-3">Nama Peminjam</th>
                <th className="px-4 py-3">Total Pinjaman</th>
                <th className="px-4 py-3">Progress</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filteredLoans.map((loan) => (
                <tr key={loan.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-4 py-3 font-medium text-slate-500 text-xs">
                    {loan.id.slice(0, 8)}
                  </td>
                  <td className="px-4 py-3 font-semibold text-slate-900 text-xs">
                    {loan.nama}
                    {loan.bunga_rate === 0 && (
                      <span className="ml-1.5 text-[9px] px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 font-bold">
                        0%
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs">{formatRupiah(loan.nominal)}</td>
                  <td className="px-4 py-3">
                    <span className="text-xs font-medium text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                      {loan.cicilan_ke} / {loan.tenor}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        "px-2 py-0.5 rounded text-[10px] font-semibold border",
                        loan.status === "Pending"
                          ? "bg-amber-50 text-amber-600 border-amber-100"
                          : loan.status === "Rejected"
                          ? "bg-rose-50 text-rose-600 border-rose-100"
                          : loan.status === "Lunas"
                          ? "bg-slate-100 text-slate-700 border-slate-200"
                          : "bg-emerald-50 text-emerald-600 border-emerald-100"
                      )}
                    >
                      {loan.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right flex justify-end gap-1.5">
                    {loan.status === "Pending" && user?.role === "admin" && (
                      <>
                        <button
                          onClick={() => handleApproveClick(loan)}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-[10px] px-2 py-1 rounded"
                        >
                          Setujui
                        </button>
                        <button
                          onClick={async () => {
                            const res = await updateLoanStatus(loan.id, "Rejected")
                            if (!res.success) toast.error(res.error || "Gagal menolak.")
                            else toast.success("Pengajuan pinjaman ditolak.")
                          }}
                          className="bg-rose-100 hover:bg-rose-200 text-rose-700 font-medium text-[10px] px-2 py-1 rounded"
                        >
                          Tolak
                        </button>
                      </>
                    )}
                    {loan.status === "Approved" && user?.role === "admin" && (
                      <button
                        onClick={() => setPelunasanDialog({ isOpen: true, loan })}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-[10px] px-2 py-1 rounded"
                      >
                        Lunas Tunai
                      </button>
                    )}
                    <button
                      onClick={() => setDetailLoan(loan)}
                      className="text-slate-600 hover:text-slate-900 font-medium text-[11px] bg-slate-100 hover:bg-slate-200 px-2 py-1 rounded flex items-center gap-1"
                    >
                      <Info size={12} /> Detail
                    </button>
                    {user?.role === "admin" && (
                      <button
                        onClick={async () => {
                          const ok = await confirmDialog({
                            title: "Hapus Pinjaman Permanen?",
                            description: `Data pinjaman ${loan.nama} sebesar ${formatRupiah(loan.nominal)} akan dihapus permanen beserta transaksi pencairannya.`,
                            confirmLabel: "Hapus Pinjaman",
                            variant: "danger",
                          })
                          if (!ok) return
                          const res = await deleteLoan(loan.id)
                          if (!res.success) toast.error(res.error || "Gagal menghapus.")
                          else toast.success("Pinjaman berhasil dihapus.")
                        }}
                        className="text-rose-600 hover:text-rose-800 font-medium text-[11px] bg-rose-50 hover:bg-rose-100 px-2 py-1 rounded border border-rose-100 flex items-center gap-1"
                      >
                        <Trash2 size={12} /> Hapus
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {filteredLoans.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-slate-500">
                    Tidak ada data pinjaman.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Detail Pinjaman Modal */}
      {detailLoan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Rincian Angsuran Pinjaman</h2>
                <p className="text-[10px] text-slate-500">
                  {detailLoan.nama} • ID {detailLoan.id.slice(0, 8)}
                </p>
              </div>
              <button onClick={() => setDetailLoan(null)} className="text-slate-400 p-1">
                <X size={14} />
              </button>
            </div>
            <div className="p-5 space-y-2.5 text-xs">
              {(() => {
                const rate = getEffectiveRate(detailLoan)
                const pokokBln = detailLoan.nominal / detailLoan.tenor
                const bungaBln = detailLoan.nominal * (rate / 100)
                const sisaBln = Math.max(0, detailLoan.tenor - detailLoan.cicilan_ke)
                return (
                  <>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Plafon Pinjaman</span>
                      <span className="font-bold">{formatRupiah(detailLoan.nominal)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Bunga Berlaku</span>
                      <span className="font-bold">{rate}% / bulan</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Pokok / Bulan</span>
                      <span className="font-semibold">{formatRupiah(pokokBln)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Bunga / Bulan</span>
                      <span className="font-semibold">{formatRupiah(bungaBln)}</span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-slate-100">
                      <span className="font-bold text-slate-700">Total Cicilan / Bulan</span>
                      <span className="font-black text-emerald-700">
                        {formatRupiah(pokokBln + bungaBln)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Progress Cicilan</span>
                      <span className="font-semibold">
                        Ke-{detailLoan.cicilan_ke} dari {detailLoan.tenor} bulan
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Sisa Pokok Hutang</span>
                      <span className="font-bold text-rose-600">
                        {formatRupiah(pokokBln * sisaBln)}
                      </span>
                    </div>
                  </>
                )
              })()}
            </div>
          </div>
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/20 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-md overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Ajukan Pinjaman Baru</h2>
                <p className="text-[11px] text-slate-500 mt-0.5">Kalkulasi cicilan realtime</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 p-1.5">
                <X size={16} />
              </button>
            </div>

            <div className="p-5 space-y-5 overflow-y-auto">
              {user?.role === "admin" && (
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-semibold text-slate-700 uppercase">
                      Pilih Anggota
                    </label>
                    <select
                      value={selectedMemberId}
                      onChange={(e) => setSelectedMemberId(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white"
                    >
                      <option value="">-- Pilih Anggota --</option>
                      {members.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.nama}
                          {m.nik ? ` (${m.nik})` : m.email ? ` (${m.email})` : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                  <label className="flex items-center gap-2 bg-slate-50 p-3 rounded-lg border border-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isMigrationMode}
                      onChange={(e) => setIsMigrationMode(e.target.checked)}
                    />
                    <span className="text-xs font-semibold text-slate-700">
                      Ini adalah pinjaman berjalan (Migrasi)
                    </span>
                  </label>
                  <label className="flex items-center gap-2 bg-slate-50 p-3 rounded-lg border border-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isZeroInterest}
                      onChange={(e) => setIsZeroInterest(e.target.checked)}
                    />
                    <span className="text-xs font-semibold text-slate-700">
                      Pinjaman Khusus (0% Bunga)
                    </span>
                  </label>
                </div>
              )}

              <div className="space-y-2">
                <div className="flex justify-between items-end">
                  <label className="text-xs font-semibold text-slate-700 uppercase">
                    Nominal Pinjaman
                  </label>
                  <span className="text-lg font-bold text-emerald-600">{formatRupiah(amount)}</span>
                </div>
                <input
                  type="number"
                  min={0}
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-700 uppercase">
                  Tenor (Bulan)
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {[3, 5, 6, 8, 10].map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTenure(t)}
                      className={`py-1.5 rounded-md border text-xs font-semibold ${
                        tenure === t
                          ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                          : "border-slate-200 bg-white text-slate-600"
                      }`}
                    >
                      {t} Bln
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Cicilan per Bulan</span>
                  <span className="font-bold text-slate-900">
                    {formatRupiah(
                      isZeroInterest
                        ? amount / tenure
                        : (amount + amount * (bungaPinjaman / 100) * tenure) / tenure
                    )}
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Total Pengembalian</span>
                  <span className="font-bold text-emerald-600">
                    {formatRupiah(
                      isZeroInterest ? amount : amount + amount * (bungaPinjaman / 100) * tenure
                    )}
                  </span>
                </div>
              </div>

              {isMigrationMode && (
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold text-slate-700 uppercase">
                    Sudah cicil berapa kali?
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={tenure - 1}
                    value={migratedCicilanKe}
                    onChange={(e) => setMigratedCicilanKe(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm"
                  />
                </div>
              )}
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-2">
              <button
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-1.5 rounded-md text-xs font-semibold text-slate-600"
              >
                Batal
              </button>
              <button
                onClick={handleSubmitLoan}
                className="px-4 py-1.5 rounded-md text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700"
              >
                Ajukan Sekarang
              </button>
            </div>
          </div>
        </div>
      )}

      {konpensasiDialog && konpensasiDialog.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-emerald-50/50">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Konfirmasi Konpensasi Utang</h2>
                <p className="text-[10px] text-slate-500">Anggota ini memiliki pinjaman aktif</p>
              </div>
              <button onClick={() => setKonpensasiDialog(null)} className="text-slate-400 p-1">
                <X size={14} />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              {(() => {
                const oldRate = getEffectiveRate(konpensasiDialog.oldLoan)
                const sisaBulan =
                  konpensasiDialog.oldLoan.tenor - konpensasiDialog.oldLoan.cicilan_ke
                const totalLama =
                  (konpensasiDialog.oldLoan.nominal / konpensasiDialog.oldLoan.tenor +
                    konpensasiDialog.oldLoan.nominal * (oldRate / 100)) *
                  sisaBulan
                const pencairanBersih = konpensasiDialog.newLoan.nominal - totalLama
                return (
                  <>
                    <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 space-y-2">
                      <div className="flex justify-between">
                        <span>Pinjaman Baru:</span>
                        <span className="font-semibold">
                          {formatRupiah(konpensasiDialog.newLoan.nominal)}
                        </span>
                      </div>
                      <div className="flex justify-between text-rose-600">
                        <span>Pelunasan Lama ({sisaBulan}x):</span>
                        <span className="font-semibold">-{formatRupiah(totalLama)}</span>
                      </div>
                      <div
                        className={cn(
                          "flex justify-between font-bold pt-2 border-t border-slate-200",
                          pencairanBersih < 0 ? "text-rose-600" : "text-emerald-700"
                        )}
                      >
                        <span>Pencairan Bersih:</span>
                        <span>{formatRupiah(pencairanBersih)}</span>
                      </div>
                    </div>
                    {pencairanBersih < 0 && (
                      <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-medium">
                        ⚠️ Perhatian: Nominal pinjaman baru lebih kecil dari sisa pelunasan pinjaman lama!
                      </div>
                    )}
                  </>
                )
              })()}
            </div>
            <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-2">
              <button
                onClick={() => setKonpensasiDialog(null)}
                className="px-3 py-1.5 rounded-md text-xs font-semibold text-slate-600"
              >
                Batal
              </button>
              <button
                onClick={executeKonpensasi}
                className="px-3 py-1.5 rounded-md text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 flex items-center gap-1.5"
              >
                <FileText size={14} /> Setujui &amp; Print Bukti
              </button>
            </div>
          </div>
        </div>
      )}

      {pelunasanDialog && pelunasanDialog.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-emerald-50/50">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Konfirmasi Pelunasan Tunai</h2>
                <p className="text-[10px] text-slate-500">Pelunasan dipercepat sebelum jatuh tempo</p>
              </div>
              <button onClick={() => setPelunasanDialog(null)} className="text-slate-400 p-1">
                <X size={14} />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              {(() => {
                const rate = getEffectiveRate(pelunasanDialog.loan)
                const sisaBulan = pelunasanDialog.loan.tenor - pelunasanDialog.loan.cicilan_ke
                const sisaPokok =
                  (pelunasanDialog.loan.nominal / pelunasanDialog.loan.tenor) * sisaBulan
                const sisaBunga = pelunasanDialog.loan.nominal * (rate / 100) * sisaBulan
                return (
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 space-y-2">
                    <div className="flex justify-between">
                      <span>Sisa Pokok ({sisaBulan}x):</span>
                      <span className="font-semibold">{formatRupiah(sisaPokok)}</span>
                    </div>
                    <div className="flex justify-between text-amber-600">
                      <span>Sisa Bunga ({rate}%):</span>
                      <span className="font-semibold">{formatRupiah(sisaBunga)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-emerald-700 pt-2 border-t border-slate-200">
                      <span>Total Dibayar Tunai:</span>
                      <span>{formatRupiah(sisaPokok + sisaBunga)}</span>
                    </div>
                  </div>
                )
              })()}
            </div>
            <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-2">
              <button
                onClick={() => setPelunasanDialog(null)}
                className="px-3 py-1.5 rounded-md text-xs font-semibold text-slate-600"
              >
                Batal
              </button>
              <button
                onClick={executePelunasanTunai}
                className="px-3 py-1.5 rounded-md text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 flex items-center gap-1.5"
              >
                <FileText size={14} /> Lunas &amp; Print Bukti
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
