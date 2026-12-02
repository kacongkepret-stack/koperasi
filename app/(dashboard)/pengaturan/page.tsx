"use client"

import { useState, useEffect } from "react"
import { useSettingsStore } from "@/store/settingsStore"
import { formatRupiah } from "@/lib/utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Save, Plus, Trash2, KeyRound, Upload, Lock } from "lucide-react"
import { useAuthStore } from "@/store/authStore"
import { useLoanStore } from "@/store/loanStore"
import { useMemberStore } from "@/store/memberStore"
import { createClient } from "@/lib/supabase/client"
import { PasswordInput } from "@/components/ui/password-input"
import { toast } from "sonner"
import { useConfirm } from "@/components/providers/ConfirmDialogProvider"

type TabType = "profil" | "departemen" | "pengeluaran" | "operasional" | "historis" | "keamanan"

const BULAN_LIST = [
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

export default function PengaturanPage() {
  const { user } = useAuthStore()
  const confirm = useConfirm()
  const { processAllInstallments, loans } = useLoanStore()
  const { processAllSimpananWajib, members } = useMemberStore()
  const {
    companyName,
    companyCode,
    companyAddress,
    companyPhone,
    companyLogo,
    simpananWajibBulanan,
    bungaPinjaman,
    saldoAwalSistem,
    modalPerusahaan,
    maxLoanAmount,
    maxTenorMonths,
    savePropertyConfig,
    departments,
    addDepartment,
    removeDepartment,
    expenses,
    addExpense,
    lastPostedSimpananMonth,
    lastPostedCicilanMonth,
    historicalLaba,
    setHistoricalLaba,
  } = useSettingsStore()

  const [activeTab, setActiveTab] = useState<TabType>("profil")
  const [tempName, setTempName] = useState(companyName)
  const [tempCode, setTempCode] = useState(companyCode)
  const [tempAddress, setTempAddress] = useState(companyAddress)
  const [tempPhone, setTempPhone] = useState(companyPhone)
  const [tempLogoBase64, setTempLogoBase64] = useState("")
  const [tempWajib, setTempWajib] = useState(simpananWajibBulanan)
  const [tempBunga, setTempBunga] = useState(bungaPinjaman)
  const [tempAwal, setTempAwal] = useState(saldoAwalSistem)
  const [tempModal, setTempModal] = useState(modalPerusahaan || 0)
  const [tempMaxLoan, setTempMaxLoan] = useState(maxLoanAmount || 6000000)
  const [tempMaxTenor, setTempMaxTenor] = useState(maxTenorMonths || 10)
  const [newDept, setNewDept] = useState("")
  const [expenseForm, setExpenseForm] = useState({ keterangan: "", nominal: 0 })
  const [isSaved, setIsSaved] = useState(false)
  const [busyBatch, setBusyBatch] = useState(false)

  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [isPasswordLoading, setIsPasswordLoading] = useState(false)

  useEffect(() => {
    setTempName(companyName)
    setTempCode(companyCode)
    setTempAddress(companyAddress)
    setTempPhone(companyPhone)
    setTempWajib(simpananWajibBulanan)
    setTempBunga(bungaPinjaman)
    setTempAwal(saldoAwalSistem)
    setTempModal(modalPerusahaan || 0)
    setTempMaxLoan(maxLoanAmount || 6000000)
    setTempMaxTenor(maxTenorMonths || 10)
  }, [
    companyName,
    companyCode,
    companyAddress,
    companyPhone,
    simpananWajibBulanan,
    bungaPinjaman,
    saldoAwalSistem,
    modalPerusahaan,
    maxLoanAmount,
    maxTenorMonths,
  ])

  if (user?.role !== "admin") {
    return (
      <div className="flex h-full items-center justify-center p-10 text-slate-500">
        Akses ditolak. Hanya untuk Pengelola / Admin.
      </div>
    )
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    const res = await savePropertyConfig({
      name: tempName,
      code: tempCode,
      address: tempAddress,
      phone: tempPhone,
      logo_base64: tempLogoBase64 || undefined,
      simpanan_wajib_bulanan: tempWajib,
      bunga_pinjaman: tempBunga,
      saldo_awal_sistem: tempAwal,
      modal_perusahaan: tempModal,
      max_loan_amount: tempMaxLoan,
      max_tenor_months: tempMaxTenor,
    })
    if (!res.success) {
      toast.error(res.error || "Gagal menyimpan perubahan.")
      return
    }
    toast.success("Konfigurasi properti berhasil disimpan!")
    setIsSaved(true)
    setTimeout(() => setIsSaved(false), 2000)
  }

  const handleLogoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === "string") setTempLogoBase64(reader.result)
    }
    reader.readAsDataURL(file)
  }

  const handleGantiPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (newPassword !== confirmPassword) {
      toast.error("Password baru dan konfirmasi tidak cocok!")
      return
    }
    setIsPasswordLoading(true)
    try {
      const supabase = createClient()
      const { error } = await supabase.auth.updateUser({ password: newPassword })
      if (error) {
        toast.error(error.message)
      } else {
        toast.success("Password akun berhasil diperbarui!")
        setNewPassword("")
        setConfirmPassword("")
      }
    } finally {
      setIsPasswordLoading(false)
    }
  }

  const currentMonth = new Date().toISOString().slice(0, 7)

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Pengaturan Properti</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Konfigurasi profil, aturan pinjaman, dan tutup buku bulanan untuk{" "}
          <strong>{companyName}</strong>.
        </p>
      </div>

      <div className="bg-white/60 p-1 rounded-lg inline-flex flex-wrap gap-1 border border-slate-200/60 shadow-sm">
        {(["profil", "departemen", "pengeluaran", "operasional", "historis", "keamanan"] as TabType[]).map(
          (tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-1.5 rounded-md text-[11px] font-semibold transition-all capitalize ${
                activeTab === tab
                  ? "bg-slate-900 text-white shadow-sm"
                  : "text-slate-500 hover:text-slate-700 hover:bg-slate-100"
              }`}
            >
              {tab}
            </button>
          )
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="col-span-1 lg:col-span-2">
          {activeTab === "profil" && (
            <Card>
              <CardHeader className="border-b border-slate-100/50 bg-slate-50/30">
                <CardTitle className="text-sm font-semibold">Profil & Aturan Finansial Properti</CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold text-slate-700 uppercase">
                        Nama Properti / Koperasi
                      </label>
                      <input
                        type="text"
                        required
                        value={tempName}
                        onChange={(e) => setTempName(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold text-slate-700 uppercase">
                        Kode Properti
                      </label>
                      <input
                        type="text"
                        value={tempCode}
                        onChange={(e) => setTempCode(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold text-slate-700 uppercase">
                        Alamat
                      </label>
                      <input
                        type="text"
                        value={tempAddress}
                        onChange={(e) => setTempAddress(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold text-slate-700 uppercase">
                        Telepon
                      </label>
                      <input
                        type="text"
                        value={tempPhone}
                        onChange={(e) => setTempPhone(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] font-semibold text-slate-700 uppercase">
                      Logo Properti
                    </label>
                    <label className="flex items-center gap-3 p-3 border border-dashed border-slate-300 rounded-lg cursor-pointer hover:bg-slate-50">
                      <img
                        src={tempLogoBase64 || companyLogo || "/Logo.png"}
                        alt="Logo"
                        className="h-10 w-10 object-contain rounded"
                      />
                      <div className="text-xs text-slate-600 flex items-center gap-1.5">
                        <Upload size={14} /> Klik untuk ganti logo (PNG / JPG / WebP)
                      </div>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleLogoFile}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold text-slate-700 uppercase">
                        Simpanan Wajib / Bulan (Rp)
                      </label>
                      <input
                        type="number"
                        value={tempWajib}
                        onChange={(e) => setTempWajib(Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold text-slate-700 uppercase">
                        Bunga Pinjaman (%)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={tempBunga}
                        onChange={(e) => setTempBunga(Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold text-slate-700 uppercase">
                        Plafon Pinjaman Maksimal (Rp)
                      </label>
                      <input
                        type="number"
                        value={tempMaxLoan}
                        onChange={(e) => setTempMaxLoan(Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold text-slate-700 uppercase">
                        Tenor Maksimal (Bulan)
                      </label>
                      <input
                        type="number"
                        value={tempMaxTenor}
                        onChange={(e) => setTempMaxTenor(Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold text-slate-700 uppercase">
                        Sisa Uang Tunai Awal Sistem (Rp)
                      </label>
                      <input
                        type="number"
                        value={tempAwal}
                        onChange={(e) => setTempAwal(Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold text-slate-700 uppercase">
                        Suntikan Modal Perusahaan (Rp)
                      </label>
                      <input
                        type="number"
                        value={tempModal}
                        onChange={(e) => setTempModal(Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
                      />
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      className="bg-emerald-600 text-white px-4 py-2 rounded-md text-xs font-semibold hover:bg-emerald-700 flex items-center gap-2"
                    >
                      <Save size={14} /> {isSaved ? "Tersimpan!" : "Simpan Perubahan"}
                    </button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          {activeTab === "departemen" && (
            <Card>
              <CardHeader className="border-b border-slate-100/50 bg-slate-50/30">
                <CardTitle className="text-sm font-semibold">Master Departemen</CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault()
                    if (newDept && !departments.includes(newDept)) {
                      const res = await addDepartment(newDept)
                      if (!res.success) toast.error(res.error || "Gagal menambah departemen.")
                      else {
                        toast.success(`Departemen "${newDept}" ditambahkan.`)
                        setNewDept("")
                      }
                    }
                  }}
                  className="flex gap-2 mb-6"
                >
                  <input
                    type="text"
                    value={newDept}
                    onChange={(e) => setNewDept(e.target.value)}
                    placeholder="Nama Departemen Baru"
                    className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-md"
                  />
                  <button
                    type="submit"
                    className="bg-slate-900 text-white px-4 py-2 rounded-md text-xs font-semibold hover:bg-slate-800"
                  >
                    Tambah
                  </button>
                </form>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {departments.map((dept) => (
                    <div
                      key={dept}
                      className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-100 rounded-lg"
                    >
                      <span className="text-xs font-medium text-slate-700">{dept}</span>
                      <button
                        onClick={() => removeDepartment(dept)}
                        className="text-slate-400 hover:text-rose-500"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {activeTab === "pengeluaran" && (
            <Card>
              <CardHeader className="border-b border-slate-100/50 bg-slate-50/30">
                <CardTitle className="text-sm font-semibold flex items-center justify-between">
                  Pengeluaran Operasional Koperasi
                  <span className="bg-rose-50 text-rose-600 px-2 py-0.5 rounded text-[10px]">
                    Dicatat ke Arus Kas
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="p-4 bg-slate-50/50 border-b border-slate-100">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault()
                      if (expenseForm.keterangan && expenseForm.nominal > 0) {
                        const res = await addExpense(expenseForm)
                        if (!res.success) toast.error(res.error || "Gagal mencatat pengeluaran.")
                        else {
                          toast.success("Pengeluaran operasional berhasil dicatat.")
                          setExpenseForm({ keterangan: "", nominal: 0 })
                        }
                      }
                    }}
                    className="flex flex-col sm:flex-row gap-2"
                  >
                    <input
                      type="text"
                      required
                      value={expenseForm.keterangan}
                      onChange={(e) =>
                        setExpenseForm({ ...expenseForm, keterangan: e.target.value })
                      }
                      placeholder="Keterangan (ATK, Admin Bank, dll)"
                      className="flex-[2] px-3 py-2 text-xs border border-slate-200 rounded-md"
                    />
                    <input
                      type="number"
                      required
                      value={expenseForm.nominal || ""}
                      onChange={(e) =>
                        setExpenseForm({ ...expenseForm, nominal: Number(e.target.value) })
                      }
                      placeholder="Nominal"
                      className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-md"
                    />
                    <button
                      type="submit"
                      className="bg-slate-900 text-white px-3 py-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1"
                    >
                      <Plus size={14} /> Catat
                    </button>
                  </form>
                </div>
                <div className="divide-y divide-slate-100 max-h-[300px] overflow-auto">
                  {expenses.map((exp) => (
                    <div key={exp.id} className="p-4 flex justify-between items-center">
                      <div>
                        <p className="text-xs font-semibold text-slate-900">{exp.keterangan}</p>
                        <p className="text-[10px] text-slate-500">{exp.tanggal}</p>
                      </div>
                      <div className="text-xs font-bold text-rose-600">
                        - {formatRupiah(exp.nominal)}
                      </div>
                    </div>
                  ))}
                  {expenses.length === 0 && (
                    <div className="p-8 text-center text-xs text-slate-500">
                      Belum ada data pengeluaran.
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {activeTab === "operasional" && (
            <Card>
              <CardHeader className="border-b border-slate-100/50 bg-slate-50/30">
                <CardTitle className="text-sm font-semibold flex items-center justify-between">
                  Proses Bulanan Massal (Tutup Buku)
                  <span className="bg-amber-50 text-amber-600 px-2 py-0.5 rounded text-[10px]">
                    Tindakan Atomik Server
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6 space-y-6">
                <div className="p-4 border border-slate-200 rounded-xl bg-slate-50/50">
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="text-sm font-bold text-slate-800">Setoran Wajib Bulanan</h3>
                    {lastPostedSimpananMonth === currentMonth && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                        <Lock size={10} /> Terkunci ({currentMonth})
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mb-4">
                    Proses potong gaji/tambah saldo simpanan wajib untuk seluruh anggota aktif.
                  </p>
                  <button
                    disabled={busyBatch || lastPostedSimpananMonth === currentMonth}
                    onClick={async () => {
                      const activeCount = members.filter((m) => m.status === "Aktif").length
                      if (activeCount === 0) {
                        toast.warning("Tidak ada anggota aktif.")
                        return
                      }
                      const ok = await confirm({
                        title: "Proses Simpanan Wajib Bulanan?",
                        description: `Proses simpanan wajib (${formatRupiah(simpananWajibBulanan)}) untuk ${activeCount} anggota aktif bulan ${currentMonth}? Tindakan ini dicatat permanen di server.`,
                        confirmLabel: "Ya, Proses Sekarang",
                      })
                      if (!ok) return

                      setBusyBatch(true)
                      try {
                        const res = await processAllSimpananWajib()
                        if (!res.success) toast.error(res.error || "Gagal memproses simpanan wajib.")
                        else toast.success(`Berhasil memproses simpanan wajib untuk ${res.count} anggota!`)
                      } finally {
                        setBusyBatch(false)
                      }
                    }}
                    className="bg-teal-600 disabled:bg-slate-300 text-white px-4 py-2 rounded-lg text-xs font-semibold hover:bg-teal-700"
                  >
                    Proses Setoran Wajib ({formatRupiah(simpananWajibBulanan)})
                  </button>
                </div>

                <div className="p-4 border border-slate-200 rounded-xl bg-slate-50/50">
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="text-sm font-bold text-slate-800">Cicilan Pinjaman Bulanan</h3>
                    {lastPostedCicilanMonth === currentMonth && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                        <Lock size={10} /> Terkunci ({currentMonth})
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mb-4">
                    Proses penagihan cicilan pokok & bunga untuk anggota dengan pinjaman aktif.
                  </p>
                  <button
                    disabled={busyBatch || lastPostedCicilanMonth === currentMonth}
                    onClick={async () => {
                      const activeLoansCount = loans.filter((l) => l.status === "Approved").length
                      if (activeLoansCount === 0) {
                        toast.warning("Tidak ada pinjaman aktif.")
                        return
                      }
                      const ok = await confirm({
                        title: "Proses Cicilan Pinjaman Bulanan?",
                        description: `Proses cicilan pinjaman untuk ${activeLoansCount} pinjaman aktif bulan ${currentMonth}? Tenor & bunga akan otomatis tercatat.`,
                        confirmLabel: "Ya, Proses Cicilan",
                      })
                      if (!ok) return

                      setBusyBatch(true)
                      try {
                        const res = await processAllInstallments()
                        if (!res.success) toast.error(res.error || "Gagal memproses cicilan pinjaman.")
                        else toast.success(`Berhasil memproses ${res.count} cicilan pinjaman!`)
                      } finally {
                        setBusyBatch(false)
                      }
                    }}
                    className="bg-emerald-600 disabled:bg-slate-300 text-white px-4 py-2 rounded-lg text-xs font-semibold hover:bg-emerald-700"
                  >
                    Proses Cicilan Pinjaman
                  </button>
                </div>
              </CardContent>
            </Card>
          )}

          {activeTab === "historis" && (
            <Card>
              <CardHeader className="border-b border-slate-100/50 bg-slate-50/30">
                <CardTitle className="text-sm font-semibold">
                  Data Historis Laba Bunga (Tahun {new Date().getFullYear()})
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <p className="mb-4 text-xs text-slate-500">
                  Masukkan data laba bunga untuk bulan-bulan sebelum migrasi ke sistem ini.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {BULAN_LIST.map((bulan) => (
                    <div key={bulan} className="space-y-1.5">
                      <label className="text-[11px] font-semibold text-slate-700 uppercase">
                        {bulan}
                      </label>
                      <input
                        type="number"
                        value={historicalLaba[`${new Date().getFullYear()}-${bulan}`] || ""}
                        onChange={(e) =>
                          setHistoricalLaba(
                            `${new Date().getFullYear()}-${bulan}`,
                            Number(e.target.value)
                          )
                        }
                        placeholder={`Laba ${bulan}`}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
                      />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {activeTab === "keamanan" && (
            <Card>
              <CardHeader className="border-b border-slate-100/50 bg-slate-50/30">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <KeyRound size={16} /> Keamanan Akun
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <form onSubmit={handleGantiPassword} className="space-y-4 max-w-sm">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-semibold text-slate-700 uppercase">
                      Password Baru
                    </label>
                    <PasswordInput
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      minLength={8}
                      showLockIcon={false}
                      className="rounded-md bg-white py-2"
                      placeholder="Minimal 8 karakter"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-semibold text-slate-700 uppercase">
                      Konfirmasi Password Baru
                    </label>
                    <PasswordInput
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      minLength={8}
                      showLockIcon={false}
                      className="rounded-md bg-white py-2"
                      placeholder="Ulangi password baru"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isPasswordLoading}
                    className="bg-slate-900 text-white px-4 py-2 rounded-md text-xs font-semibold hover:bg-slate-800"
                  >
                    {isPasswordLoading ? "Menyimpan..." : "Simpan Password Baru"}
                  </button>
                </form>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
