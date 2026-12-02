"use client"

import { useState } from "react"
import * as XLSX from "xlsx"
import { toast } from "sonner"
import { useMemberStore, type Anggota } from "@/store/memberStore"
import { formatRupiah, cn } from "@/lib/utils"
import {
  Search,
  Filter,
  MoreHorizontal,
  Briefcase,
  Calendar,
  Plus,
  X,
  KeyRound,
  Pencil,
  Trash2,
  FileSpreadsheet,
  Download,
  Upload,
} from "lucide-react"
import { useAuthStore } from "@/store/authStore"
import { useSettingsStore } from "@/store/settingsStore"
import { useConfirm } from "@/components/providers/ConfirmDialogProvider"

export default function AnggotaPage() {
  const confirmDialog = useConfirm()
  const {
    members,
    addMember,
    updateMemberProfile,
    provisionMemberAuth,
    bulkProvisionMemberAuth,
    deleteMember,
    bulkImportMembers,
    setSaldoAwal,
    distributeMemberShu,
  } = useMemberStore()
  const { user } = useAuthStore()
  const { departments } = useSettingsStore()

  const [searchTerm, setSearchTerm] = useState("")
  const [selectedDept, setSelectedDept] = useState("Semua")
  const [selectedUser, setSelectedUser] = useState<Anggota | null>(null)
  const [isAddMode, setIsAddMode] = useState(false)
  const [isEditProfileMode, setIsEditProfileMode] = useState(false)
  const [isPortalModalOpen, setIsPortalModalOpen] = useState(false)
  const [isBulkAuthModalOpen, setIsBulkAuthModalOpen] = useState(false)
  const [bulkAuthMode, setBulkAuthMode] = useState<"activate_only" | "activate_and_reset">(
    "activate_only"
  )
  const [bulkAuthLoading, setBulkAuthLoading] = useState(false)
  const [bulkAuthResults, setBulkAuthResults] = useState<
    Array<{
      id: string
      nik: string
      nama: string
      email: string
      tempPin: string
      action: "created" | "reset"
    }>
  >([])
  const [isImportModalOpen, setIsImportModalOpen] = useState(false)
  const [isEditSaldoMode, setIsEditSaldoMode] = useState(false)
  const [isBagiShuMode, setIsBagiShuMode] = useState(false)

  const [saldoForm, setSaldoForm] = useState({ pokok: 0, wajib: 0, shu: 0 })
  const [shuForm, setShuForm] = useState({ totalHak: 0, dicairkan: 0 })
  const [editProfileForm, setEditProfileForm] = useState({
    nik: "",
    email: "",
    nama: "",
    departemen: "",
    status: "Aktif" as "Aktif" | "Inaktif",
    app_role: "MEMBER" as "MEMBER" | "ADMIN",
  })
  const [portalEmail, setPortalEmail] = useState("")
  const [createdPinBanner, setCreatedPinBanner] = useState<{
    nama: string
    email: string
    pin: string
  } | null>(null)
  const [saving, setSaving] = useState(false)

  const [importRows, setImportRows] = useState<
    Array<{
      nik: string
      nama: string
      email: string
      departemen: string
      status: "Aktif" | "Inaktif"
      saldo_pokok: number
      saldo_wajib: number
      saldo_shu: number
    }>
  >([])

  const [formData, setFormData] = useState({
    nik: "",
    nama: "",
    email: "",
    departemen: departments[0] || "Front Office",
    status: "Aktif" as "Aktif" | "Inaktif",
    app_role: "MEMBER" as "MEMBER" | "ADMIN",
  })

  const deptList = [
    "Semua",
    ...Array.from(new Set([...departments, ...members.map((m) => m.departemen)])),
  ]

  const unactivatedActiveCount = members.filter(
    (m) => m.status === "Aktif" && !m.has_portal_access
  ).length

  const filteredData = members.filter((anggota) => {
    const q = searchTerm.toLowerCase()
    const matchesSearch =
      anggota.nama.toLowerCase().includes(q) ||
      anggota.nik.toLowerCase().includes(q) ||
      (anggota.email || "").toLowerCase().includes(q)
    const matchesDept = selectedDept === "Semua" || anggota.departemen === selectedDept
    return matchesSearch && matchesDept
  })

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await addMember({
        nik: formData.nik,
        nama: formData.nama,
        departemen: formData.departemen,
        status: formData.status,
        email: formData.email || undefined,
        app_role: formData.app_role,
      })
      if (!res.success) {
        toast.error(res.error || "Gagal menambahkan anggota.")
      } else {
        toast.success(`Anggota "${formData.nama}" berhasil ditambahkan!`)
        if (res.tempPin && formData.email) {
          setCreatedPinBanner({
            nama: formData.nama,
            email: formData.email,
            pin: res.tempPin,
          })
        }
        setIsAddMode(false)
        setFormData({
          nik: "",
          nama: "",
          email: "",
          departemen: departments[0] || "Front Office",
          status: "Aktif",
          app_role: "MEMBER",
        })
      }
    } finally {
      setSaving(false)
    }
  }

  const handleDownloadTemplate = () => {
    const templateRows = [
      {
        NIK: "EMP-001",
        NAMA: "Budi Santoso",
        EMAIL: "budi@perusahaan.com",
        DEPARTEMEN: departments[0] || "Umum",
        STATUS: "Aktif",
        SALDO_POKOK: 0,
        SALDO_WAJIB: 1000000,
        SALDO_SHU: 0,
      },
    ]
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(templateRows), "Template Anggota")
    XLSX.writeFile(wb, "Template_Import_Anggota_KoperasiHub.xlsx")
  }

  const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const buf = await file.arrayBuffer()
      const wb = XLSX.read(buf)
      const ws = wb.Sheets[wb.SheetNames[0]]
      const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws)

      const parsed = json
        .map((row) => ({
          nik: String(row.NIK || row.nik || row.Username || "").trim(),
          nama: String(row.NAMA || row.nama || row.Nama || "").trim(),
          email: String(row.EMAIL || row.email || row.Email || "").trim().toLowerCase(),
          departemen: String(row.DEPARTEMEN || row.departemen || row.Dept || "Umum").trim(),
          status: (String(row.STATUS || row.status || "Aktif").trim() === "Inaktif"
            ? "Inaktif"
            : "Aktif") as "Aktif" | "Inaktif",
          saldo_pokok: Number(row.SALDO_POKOK || row.saldo_pokok || 0) || 0,
          saldo_wajib: Number(row.SALDO_WAJIB || row.saldo_wajib || 0) || 0,
          saldo_shu: Number(row.SALDO_SHU || row.saldo_shu || 0) || 0,
        }))
        .filter((r) => r.nama)

      setImportRows(parsed)
      if (parsed.length === 0) {
        toast.error("Tidak ditemukan baris valid dengan kolom NAMA.")
      }
    } catch {
      toast.error("Gagal membaca file Excel.")
    }
  }

  const handleBulkActivateSubmit = async () => {
    const targetIds = members
      .filter((m) => m.status === "Aktif")
      .filter((m) => (bulkAuthMode === "activate_only" ? !m.has_portal_access : true))
      .map((m) => m.id)

    if (targetIds.length === 0) {
      toast.warning("Tidak ada anggota aktif yang memenuhi kriteria.")
      return
    }

    setBulkAuthLoading(true)
    try {
      const res = await bulkProvisionMemberAuth(targetIds, bulkAuthMode)
      if (!res.success) {
        toast.error(res.error || "Gagal memproses aktivasi massal.")
        return
      }
      setBulkAuthResults(res.results)
      if (res.results.length > 0) {
        toast.success(`${res.results.length} akun anggota berhasil diaktifkan / di-reset PIN-nya!`)
      } else {
        toast.warning("Tidak ada akun yang berhasil diproses. Periksa kelengkapan email anggota.")
      }
    } finally {
      setBulkAuthLoading(false)
    }
  }

  const handleDownloadPinsExcel = () => {
    if (bulkAuthResults.length === 0) return
    const rows = bulkAuthResults.map((r, i) => ({
      NO: i + 1,
      NIK: r.nik,
      NAMA: r.nama,
      EMAIL_LOGIN: r.email,
      PIN_SEMENTARA: r.tempPin,
      KETERANGAN: r.action === "created" ? "Akun Baru" : "Reset PIN",
    }))
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), "Daftar PIN Portal")
    XLSX.writeFile(wb, "Daftar_PIN_Portal_Anggota.xlsx")
  }

  const handleExecuteImport = async () => {
    if (importRows.length === 0) return
    setSaving(true)
    try {
      const res = await bulkImportMembers(importRows)
      if (!res.success) {
        toast.error(res.error || "Gagal mengimpor data anggota.")
        return
      }
      toast.success(
        `Berhasil impor ${res.imported} anggota${res.skipped ? ` (${res.skipped} duplikat dilewati)` : ""}!`
      )
      setImportRows([])
      setIsImportModalOpen(false)
    } finally {
      setSaving(false)
    }
  }

  if (user?.role === "member") {
    return (
      <div className="flex items-center justify-center h-full p-10 text-slate-500">
        Anda tidak memiliki akses ke halaman ini.
      </div>
    )
  }

  return (
    <div className="space-y-4 animate-in fade-in duration-500 relative flex h-[calc(100vh-8rem)] flex-col">
      {createdPinBanner && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 text-xs text-emerald-900">
            <KeyRound size={18} className="text-emerald-600 shrink-0" />
            <div>
              Akun portal untuk <strong>{createdPinBanner.nama}</strong> ({createdPinBanner.email})
              aktif! PIN Sementara (wajib ganti saat login pertama):{" "}
              <code className="px-2 py-0.5 bg-white border border-emerald-300 rounded font-black text-emerald-700">
                {createdPinBanner.pin}
              </code>
            </div>
          </div>
          <button
            onClick={() => setCreatedPinBanner(null)}
            className="text-emerald-700 hover:text-emerald-900 p-1"
          >
            <X size={16} />
          </button>
        </div>
      )}

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 shrink-0">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Database Anggota</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Total {members.filter((m) => m.status === "Aktif").length} anggota aktif •{" "}
            {members.length} total terdaftar.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              setBulkAuthResults([])
              setBulkAuthMode(unactivatedActiveCount > 0 ? "activate_only" : "activate_and_reset")
              setIsBulkAuthModalOpen(true)
            }}
            className="bg-amber-50 border border-amber-200 hover:bg-amber-100 text-amber-800 px-3 py-2 rounded-md text-xs font-semibold shadow-xs flex items-center gap-1.5"
          >
            <KeyRound size={15} className="text-amber-600" />
            <span>Bulk Activate / Reset</span>
            <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-amber-600 text-white text-[10px] font-bold leading-none">
              {unactivatedActiveCount}
            </span>
          </button>
          <button
            onClick={() => {
              setImportRows([])
              setIsImportModalOpen(true)
            }}
            className="bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 px-3 py-2 rounded-md text-xs font-semibold shadow-xs flex items-center gap-1.5"
          >
            <FileSpreadsheet size={15} className="text-emerald-600" /> Import Excel
          </button>
          <button
            onClick={() => setIsAddMode(true)}
            className="bg-slate-900 hover:bg-slate-800 text-white px-3 py-2 rounded-md text-xs font-semibold shadow-sm flex items-center gap-1.5"
          >
            <Plus size={15} /> Tambah Anggota
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden flex flex-col flex-1">
        <div className="p-3 border-b border-slate-100 flex flex-col sm:flex-row justify-between gap-3 bg-slate-50/50 shrink-0">
          <div className="relative w-full sm:max-w-xs group">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari NIK, Email, atau Nama..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 border border-slate-200 rounded-md text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            <Filter className="h-3.5 w-3.5 text-slate-400 mr-1 shrink-0" />
            {deptList.map((dept) => (
              <button
                key={dept}
                onClick={() => setSelectedDept(dept)}
                className={cn(
                  "px-2.5 py-1 text-[11px] font-medium rounded-md transition-all whitespace-nowrap border",
                  selectedDept === dept
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                )}
              >
                {dept}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-auto flex-1 relative text-sm">
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-slate-500 text-[10px] uppercase font-semibold sticky top-0 z-10 shadow-sm">
              <tr>
                <th className="px-4 py-3">NIK</th>
                <th className="px-4 py-3">Nama &amp; Email</th>
                <th className="px-4 py-3">Departemen</th>
                <th className="px-4 py-3">Total Simpanan</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filteredData.map((anggota) => (
                <tr
                  key={anggota.id}
                  className={cn(
                    "hover:bg-slate-50/80 transition-colors group cursor-pointer",
                    selectedUser?.id === anggota.id && "bg-emerald-50/50"
                  )}
                  onClick={() => {
                    setSelectedUser(anggota)
                    setIsAddMode(false)
                  }}
                >
                  <td className="px-4 py-2.5 font-medium text-slate-600 text-xs">
                    {anggota.nik || <span className="text-slate-300">-</span>}
                  </td>
                  <td className="px-4 py-2.5 font-semibold text-slate-900 text-xs">
                    <div className="flex items-center gap-1.5">
                      <span>{anggota.nama}</span>
                      {anggota.has_portal_access && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[9px] font-bold">
                          Portal Aktif
                        </span>
                      )}
                    </div>
                    {anggota.email ? (
                      <div className="text-[10px] text-slate-500 font-normal flex items-center gap-1.5 mt-0.5">
                        <span>{anggota.email}</span>
                        {!anggota.has_portal_access && (
                          <span className="text-amber-600 font-semibold">• Belum aktivasi PIN</span>
                        )}
                      </div>
                    ) : (
                      <div className="text-[10px] text-rose-500 font-medium mt-0.5">
                        Email belum diisi
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-700 border border-slate-200">
                      {anggota.departemen}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 font-semibold text-slate-800 text-xs">
                    {formatRupiah(anggota.saldo_pokok + anggota.saldo_wajib)}
                  </td>
                  <td className="px-4 py-2.5">
                    <span
                      className={cn(
                        "inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold",
                        anggota.status === "Aktif"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      )}
                    >
                      {anggota.status}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <button className="text-slate-400 hover:text-emerald-600 p-1 rounded">
                      <MoreHorizontal size={14} />
                    </button>
                  </td>
                </tr>
              ))}
              {filteredData.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-slate-500">
                    Tidak ada data anggota.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail & Add Drawer */}
      {(selectedUser || isAddMode) && (
        <>
          <div
            className="fixed inset-0 bg-slate-900/10 backdrop-blur-sm z-40"
            onClick={() => {
              setSelectedUser(null)
              setIsAddMode(false)
            }}
          />
          <div className="fixed inset-y-0 right-0 w-full max-w-sm bg-white shadow-2xl z-50 border-l border-slate-200 flex flex-col">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <h2 className="text-sm font-bold text-slate-900">
                {isAddMode ? "Tambah Anggota Baru" : "Detail Anggota"}
              </h2>
              <button
                onClick={() => {
                  setSelectedUser(null)
                  setIsAddMode(false)
                }}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-md hover:bg-slate-100"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5 flex-1 overflow-y-auto">
              {isAddMode ? (
                <form onSubmit={handleAddMember} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-semibold text-slate-700 uppercase">
                      NIK (Opsional)
                    </label>
                    <input
                      type="text"
                      value={formData.nik}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          nik: e.target.value.toLowerCase().replace(/\s+/g, ""),
                        })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
                      placeholder="Opsional, contoh: EMP-001"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-semibold text-slate-700 uppercase">
                      Nama Lengkap *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.nama}
                      onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
                      placeholder="Masukkan nama lengkap"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-semibold text-slate-700 uppercase">
                      Email Portal (Opsional)
                    </label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
                      placeholder="Isi jika anggota boleh login mandiri"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold text-slate-700 uppercase">
                        Departemen
                      </label>
                      <select
                        value={formData.departemen}
                        onChange={(e) => setFormData({ ...formData, departemen: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white"
                      >
                        {departments.map((dept) => (
                          <option key={dept} value={dept}>
                            {dept}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold text-slate-700 uppercase">
                        Peran Portal
                      </label>
                      <select
                        value={formData.app_role}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            app_role: e.target.value as "MEMBER" | "ADMIN",
                          })
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white"
                      >
                        <option value="MEMBER">Anggota</option>
                        <option value="ADMIN">Admin Koperasi</option>
                      </select>
                    </div>
                  </div>
                  <div className="pt-4 border-t border-slate-100">
                    <button
                      type="submit"
                      disabled={saving}
                      className="w-full bg-slate-900 text-white py-2 rounded-md text-sm font-semibold hover:bg-slate-800"
                    >
                      {saving ? "Menyimpan..." : "Simpan Data"}
                    </button>
                  </div>
                </form>
              ) : selectedUser ? (
                <div className="space-y-5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 text-lg font-bold border border-slate-200">
                        {selectedUser.nama.charAt(0)}
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">{selectedUser.nama}</h3>
                        <p className="text-[11px] text-slate-500 font-medium">
                          {selectedUser.nik || "NIK belum diisi"}
                        </p>
                        <span
                          className={cn(
                            "inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded",
                            selectedUser.status === "Aktif"
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-slate-100 text-slate-600"
                          )}
                        >
                          {selectedUser.status} • {selectedUser.app_role || "MEMBER"}
                        </span>
                      </div>
                    </div>

                    <div className="flex gap-1">
                      <button
                        onClick={() => {
                          setEditProfileForm({
                            nik: selectedUser.nik,
                            email: selectedUser.email || "",
                            nama: selectedUser.nama,
                            departemen: selectedUser.departemen,
                            status: selectedUser.status,
                            app_role: selectedUser.app_role === "ADMIN" ? "ADMIN" : "MEMBER",
                          })
                          setIsEditProfileMode(true)
                        }}
                        className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50"
                        title="Edit Profil & Status"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        onClick={async () => {
                          const ok = await confirmDialog({
                            title: "Hapus / Arsipkan Anggota?",
                            description: `Anggota "${selectedUser.nama}" akan diarsipkan dari daftar aktif.`,
                            confirmLabel: "Ya, Hapus",
                            variant: "danger",
                          })
                          if (!ok) return
                          const res = await deleteMember(selectedUser.id)
                          if (!res.success) toast.error(res.error || "Gagal menghapus anggota.")
                          else {
                            toast.success("Anggota berhasil diarsipkan.")
                            setSelectedUser(null)
                          }
                        }}
                        className="p-1.5 rounded-md border border-rose-200 text-rose-600 hover:bg-rose-50"
                        title="Hapus Anggota"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
                      <div className="text-[10px] text-slate-500 mb-1 flex items-center gap-1">
                        <Briefcase size={12} /> Departemen
                      </div>
                      <div className="text-xs font-semibold text-slate-900">
                        {selectedUser.departemen}
                      </div>
                    </div>
                    <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
                      <div className="text-[10px] text-slate-500 mb-1 flex items-center gap-1">
                        <Calendar size={12} /> Bergabung
                      </div>
                      <div className="text-xs font-semibold text-slate-900">
                        {new Date(selectedUser.bergabung_sejak).toLocaleDateString("id-ID", {
                          month: "short",
                          year: "numeric",
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Akses Portal Login */}
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase text-slate-500">
                        Akses Login Portal
                      </span>
                      <button
                        onClick={() => {
                          setPortalEmail(selectedUser.email || "")
                          setIsPortalModalOpen(true)
                        }}
                        className="text-[11px] font-bold text-emerald-700 hover:underline flex items-center gap-1"
                      >
                        <KeyRound size={12} />
                        {selectedUser.has_portal_access ? "Reset PIN" : "Aktifkan Login"}
                      </button>
                    </div>
                    <div className="text-xs text-slate-700 space-y-1">
                      <div>
                        Email:{" "}
                        {selectedUser.email ? (
                          <strong>{selectedUser.email}</strong>
                        ) : (
                          <span className="text-rose-500">Belum diisi</span>
                        )}
                      </div>
                      <div>
                        Status Login:{" "}
                        {selectedUser.has_portal_access ? (
                          <span className="text-emerald-700 font-bold">Aktif</span>
                        ) : (
                          <span className="text-amber-600 font-semibold">Belum Aktivasi PIN</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <h4 className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                        Informasi Finansial
                      </h4>
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            setShuForm({ totalHak: 0, dicairkan: 0 })
                            setIsBagiShuMode(true)
                          }}
                          className="text-[10px] font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded"
                        >
                          Bagikan SHU
                        </button>
                        <button
                          onClick={() => {
                            setSaldoForm({
                              pokok: selectedUser.saldo_pokok,
                              wajib: selectedUser.saldo_wajib,
                              shu: selectedUser.saldo_shu || 0,
                            })
                            setIsEditSaldoMode(true)
                          }}
                          className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded"
                        >
                          Edit Saldo Awal
                        </button>
                      </div>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-100">
                      <div className="p-3 flex justify-between items-center text-xs">
                        <span className="text-slate-600">Simpanan Pokok</span>
                        <span className="font-bold text-slate-900">
                          {formatRupiah(selectedUser.saldo_pokok)}
                        </span>
                      </div>
                      <div className="p-3 flex justify-between items-center text-xs">
                        <span className="text-slate-600">Simpanan Wajib</span>
                        <span className="font-bold text-slate-900">
                          {formatRupiah(selectedUser.saldo_wajib)}
                        </span>
                      </div>
                      <div className="p-3 flex justify-between items-center text-xs">
                        <span className="text-slate-600">Saldo SHU</span>
                        <span className="font-bold text-slate-900">
                          {formatRupiah(selectedUser.saldo_shu || 0)}
                        </span>
                      </div>
                      <div className="p-3 flex justify-between items-center text-xs bg-slate-50/50">
                        <span className="text-slate-600 font-semibold">Total Saldo</span>
                        <span className="font-bold text-emerald-600">
                          {formatRupiah(
                            selectedUser.saldo_pokok +
                              selectedUser.saldo_wajib +
                              (selectedUser.saldo_shu || 0)
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          </div>

          {/* Edit Profil & Status Modal */}
          {isEditProfileMode && selectedUser && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
              <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-sm overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                  <h2 className="text-sm font-bold text-slate-900">Edit Profil Anggota</h2>
                  <button onClick={() => setIsEditProfileMode(false)} className="text-slate-400 p-1">
                    <X size={14} />
                  </button>
                </div>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault()
                    const res = await updateMemberProfile(selectedUser.id, editProfileForm)
                    if (!res.success) {
                      toast.error(res.error || "Gagal menyimpan profil.")
                      return
                    }
                    setSelectedUser({
                      ...selectedUser,
                      nik: editProfileForm.nik,
                      email: editProfileForm.email,
                      nama: editProfileForm.nama,
                      departemen: editProfileForm.departemen,
                      status: editProfileForm.status,
                      app_role: editProfileForm.app_role,
                    })
                    setIsEditProfileMode(false)
                    toast.success("Profil anggota berhasil diperbarui!")
                  }}
                >
                  <div className="p-5 space-y-3.5 text-xs">
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700 uppercase">NIK (Opsional)</label>
                      <input
                        type="text"
                        value={editProfileForm.nik}
                        onChange={(e) =>
                          setEditProfileForm({
                            ...editProfileForm,
                            nik: e.target.value.toLowerCase().replace(/\s+/g, ""),
                          })
                        }
                        placeholder="Kosongkan atau isi kode NIK"
                        className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700 uppercase">Email Login</label>
                      <input
                        type="email"
                        value={editProfileForm.email}
                        onChange={(e) =>
                          setEditProfileForm({ ...editProfileForm, email: e.target.value })
                        }
                        placeholder="nama@perusahaan.com"
                        className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700 uppercase">Nama Lengkap</label>
                      <input
                        type="text"
                        required
                        value={editProfileForm.nama}
                        onChange={(e) =>
                          setEditProfileForm({ ...editProfileForm, nama: e.target.value })
                        }
                        className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700 uppercase">Departemen</label>
                      <select
                        value={editProfileForm.departemen}
                        onChange={(e) =>
                          setEditProfileForm({ ...editProfileForm, departemen: e.target.value })
                        }
                        className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm bg-white"
                      >
                        {departments.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="font-semibold text-slate-700 uppercase">Status</label>
                        <select
                          value={editProfileForm.status}
                          onChange={(e) =>
                            setEditProfileForm({
                              ...editProfileForm,
                              status: e.target.value as "Aktif" | "Inaktif",
                            })
                          }
                          className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm bg-white"
                        >
                          <option value="Aktif">Aktif</option>
                          <option value="Inaktif">Inaktif</option>
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="font-semibold text-slate-700 uppercase">Peran</label>
                        <select
                          value={editProfileForm.app_role}
                          onChange={(e) =>
                            setEditProfileForm({
                              ...editProfileForm,
                              app_role: e.target.value as "MEMBER" | "ADMIN",
                            })
                          }
                          className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm bg-white"
                        >
                          <option value="MEMBER">Anggota</option>
                          <option value="ADMIN">Admin</option>
                        </select>
                      </div>
                    </div>
                  </div>
                  <div className="p-4 border-t bg-slate-50 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setIsEditProfileMode(false)}
                      className="px-3 py-1.5 rounded-md text-xs font-semibold text-slate-600"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-md text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700"
                    >
                      Simpan
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Aktivasi / Reset PIN Portal Modal */}
          {isPortalModalOpen && selectedUser && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
              <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-sm overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-emerald-50/50">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      {selectedUser.has_portal_access ? "Reset PIN Portal" : "Aktifkan Login Portal"}
                    </h2>
                    <p className="text-[10px] text-slate-500">{selectedUser.nama}</p>
                  </div>
                  <button onClick={() => setIsPortalModalOpen(false)} className="text-slate-400 p-1">
                    <X size={14} />
                  </button>
                </div>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault()
                    const res = await provisionMemberAuth(selectedUser.id, portalEmail)
                    if (!res.success) {
                      toast.error(res.error || "Gagal memproses akses portal.")
                      return
                    }
                    setSelectedUser({
                      ...selectedUser,
                      email: res.email,
                      has_portal_access: true,
                    })
                    if (res.tempPin && res.email) {
                      setCreatedPinBanner({
                        nama: selectedUser.nama,
                        email: res.email,
                        pin: res.tempPin,
                      })
                    }
                    setIsPortalModalOpen(false)
                    toast.success("Akses login & PIN sementara siap diberikan ke anggota!")
                  }}
                >
                  <div className="p-5 space-y-3">
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Sistem akan membuatkan PIN sementara 8 digit. Anggota wajib mengganti password saat login pertama kali.
                    </p>
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold text-slate-700 uppercase">
                        Email Login Anggota
                      </label>
                      <input
                        type="email"
                        required
                        value={portalEmail}
                        onChange={(e) => setPortalEmail(e.target.value)}
                        placeholder="karyawan@hotel.com"
                        className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm"
                      />
                    </div>
                  </div>
                  <div className="p-4 border-t bg-slate-50 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setIsPortalModalOpen(false)}
                      className="px-3 py-1.5 rounded-md text-xs font-semibold text-slate-600"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-md text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700"
                    >
                      Buat / Reset PIN
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {isEditSaldoMode && selectedUser && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
              <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-sm overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">Set Saldo Awal</h2>
                    <p className="text-[10px] text-slate-500">
                      {selectedUser.nama}
                      {selectedUser.nik ? ` (${selectedUser.nik})` : ""}
                    </p>
                  </div>
                  <button onClick={() => setIsEditSaldoMode(false)} className="text-slate-400 p-1">
                    <X size={14} />
                  </button>
                </div>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault()
                    const res = await setSaldoAwal(
                      selectedUser.id,
                      saldoForm.pokok,
                      saldoForm.wajib,
                      saldoForm.shu
                    )
                    if (!res.success) {
                      toast.error(res.error || "Gagal menyimpan saldo.")
                      return
                    }
                    setSelectedUser({
                      ...selectedUser,
                      saldo_pokok: saldoForm.pokok,
                      saldo_wajib: saldoForm.wajib,
                      saldo_shu: saldoForm.shu,
                    })
                    setIsEditSaldoMode(false)
                    toast.success("Saldo anggota berhasil diperbarui.")
                  }}
                >
                  <div className="p-5 space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold text-slate-700 uppercase">
                        Simpanan Pokok
                      </label>
                      <input
                        type="number"
                        value={saldoForm.pokok || ""}
                        onChange={(e) =>
                          setSaldoForm({ ...saldoForm, pokok: Number(e.target.value) })
                        }
                        className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold text-slate-700 uppercase">
                        Simpanan Wajib
                      </label>
                      <input
                        type="number"
                        value={saldoForm.wajib || ""}
                        onChange={(e) =>
                          setSaldoForm({ ...saldoForm, wajib: Number(e.target.value) })
                        }
                        className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold text-slate-700 uppercase">
                        Saldo SHU Tahun Lalu
                      </label>
                      <input
                        type="number"
                        value={saldoForm.shu || ""}
                        onChange={(e) => setSaldoForm({ ...saldoForm, shu: Number(e.target.value) })}
                        className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm"
                      />
                    </div>
                  </div>
                  <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setIsEditSaldoMode(false)}
                      className="px-3 py-1.5 rounded-md text-xs font-semibold text-slate-600"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-md text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700"
                    >
                      Simpan Saldo
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {isBagiShuMode && selectedUser && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
              <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-sm overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-indigo-50/50">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">Pembagian SHU Tahunan</h2>
                    <p className="text-[10px] text-slate-500">{selectedUser.nama}</p>
                  </div>
                  <button onClick={() => setIsBagiShuMode(false)} className="text-slate-400 p-1">
                    <X size={14} />
                  </button>
                </div>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault()
                    const res = await distributeMemberShu(
                      selectedUser.id,
                      shuForm.totalHak,
                      shuForm.dicairkan
                    )
                    if (!res.success) {
                      toast.error(res.error || "Gagal membagikan SHU.")
                      return
                    }
                    const sisa = shuForm.totalHak - shuForm.dicairkan
                    setSelectedUser({
                      ...selectedUser,
                      saldo_shu: (selectedUser.saldo_shu || 0) + sisa,
                    })
                    setIsBagiShuMode(false)
                    toast.success("SHU berhasil dibagikan!")
                  }}
                >
                  <div className="p-5 space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold text-slate-700 uppercase">
                        Total Hak SHU
                      </label>
                      <input
                        type="number"
                        required
                        min={0}
                        value={shuForm.totalHak || ""}
                        onChange={(e) =>
                          setShuForm({ ...shuForm, totalHak: Number(e.target.value) })
                        }
                        className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold text-slate-700 uppercase">
                        SHU Dicairkan (Tunai/Transfer)
                      </label>
                      <input
                        type="number"
                        required
                        min={0}
                        max={shuForm.totalHak}
                        value={shuForm.dicairkan || ""}
                        onChange={(e) =>
                          setShuForm({ ...shuForm, dicairkan: Number(e.target.value) })
                        }
                        className="w-full px-3 py-2 border border-rose-200 bg-rose-50 rounded-md text-sm text-rose-900"
                      />
                    </div>
                    <div className="flex justify-between items-center text-sm pt-2 border-t border-slate-100">
                      <span className="text-slate-600 font-semibold">Masuk Saldo SHU:</span>
                      <span className="font-bold text-emerald-600">
                        {formatRupiah(shuForm.totalHak - shuForm.dicairkan)}
                      </span>
                    </div>
                  </div>
                  <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setIsBagiShuMode(false)}
                      className="px-3 py-1.5 rounded-md text-xs font-semibold text-slate-600"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-md text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700"
                    >
                      Simpan Pembagian
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </>
      )}

      {/* Bulk Import Excel Modal */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <div className="flex items-center gap-2">
                <FileSpreadsheet size={16} className="text-emerald-600" />
                <h2 className="text-sm font-bold text-slate-900">Import Massal Anggota dari Excel</h2>
              </div>
              <button onClick={() => setIsImportModalOpen(false)} className="text-slate-400 p-1">
                <X size={16} />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl p-3">
                <span className="text-slate-600">Belum punya format Excel-nya?</span>
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 font-bold text-emerald-700 hover:bg-emerald-50"
                >
                  <Download size={13} /> Unduh Template
                </button>
              </div>

              <label className="flex flex-col items-center justify-center h-28 border-2 border-dashed border-slate-300 rounded-xl hover:bg-slate-50 cursor-pointer">
                <Upload size={20} className="text-slate-400 mb-1.5" />
                <span className="font-semibold text-slate-700">
                  Pilih file Excel (.xlsx / .csv)
                </span>
                <span className="text-[10px] text-slate-400 mt-0.5 text-center">
                  Kolom wajib: NAMA (opsional: NIK, EMAIL, DEPARTEMEN, STATUS, SALDO_POKOK, SALDO_WAJIB, SALDO_SHU)
                </span>
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleExcelUpload}
                  className="hidden"
                />
              </label>

              {importRows.length > 0 && (
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-3 py-2 bg-emerald-50 text-emerald-800 font-bold">
                    Siap diimpor: {importRows.length} baris anggota
                  </div>
                  <div className="max-h-40 overflow-auto divide-y divide-slate-100">
                    {importRows.slice(0, 8).map((r, i) => (
                      <div key={i} className="px-3 py-1.5 flex justify-between gap-2">
                        <span className="truncate">
                          <strong>{r.nama}</strong>
                          {r.nik ? ` (${r.nik})` : ""}
                          {r.email ? ` • ${r.email}` : ""}
                        </span>
                        <span className="text-slate-500 shrink-0">{r.departemen}</span>
                      </div>
                    ))}
                    {importRows.length > 8 && (
                      <div className="px-3 py-1.5 text-slate-400 text-center">
                        +{importRows.length - 8} baris lainnya...
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
            <div className="p-4 border-t bg-slate-50 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsImportModalOpen(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={importRows.length === 0 || saving}
                onClick={handleExecuteImport}
                className="px-4 py-1.5 rounded-lg text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300"
              >
                {saving ? "Mengimpor..." : `Import ${importRows.length} Anggota`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Activate / Reset Portal Modal */}
      {isBulkAuthModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-amber-50/70">
              <div className="flex items-center gap-2">
                <KeyRound size={16} className="text-amber-600" />
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Bulk Activate / Reset Login Portal Anggota
                  </h2>
                  <p className="text-[10px] text-slate-500">
                    Buat akun login &amp; PIN sementara 8 digit sekaligus untuk anggota aktif yang memiliki email.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsBulkAuthModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setBulkAuthMode("activate_only")}
                  className={cn(
                    "p-3 rounded-xl border text-left transition-all",
                    bulkAuthMode === "activate_only"
                      ? "border-amber-500 bg-amber-50/70 ring-2 ring-amber-500/20"
                      : "border-slate-200 hover:bg-slate-50"
                  )}
                >
                  <div className="font-bold text-slate-900">
                    Aktivasi Anggota Baru ({unactivatedActiveCount})
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Hanya membuatkan login untuk anggota aktif yang belum memiliki akun portal.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setBulkAuthMode("activate_and_reset")}
                  className={cn(
                    "p-3 rounded-xl border text-left transition-all",
                    bulkAuthMode === "activate_and_reset"
                      ? "border-amber-500 bg-amber-50/70 ring-2 ring-amber-500/20"
                      : "border-slate-200 hover:bg-slate-50"
                  )}
                >
                  <div className="font-bold text-slate-900">
                    Aktivasi &amp; Reset PIN Semua ({members.filter((m) => m.status === "Aktif").length})
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Mengaktifkan akun baru sekaligus mereset ulang PIN semua anggota aktif.
                  </p>
                </button>
              </div>

              {bulkAuthResults.length > 0 && (
                <div className="border border-emerald-200 rounded-xl overflow-hidden">
                  <div className="px-4 py-2.5 bg-emerald-50 flex items-center justify-between">
                    <span className="font-bold text-emerald-900">
                      Berhasil Diproses: {bulkAuthResults.length} akun siap digunakan
                    </span>
                    <button
                      type="button"
                      onClick={handleDownloadPinsExcel}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px]"
                    >
                      <Download size={12} /> Unduh Daftar PIN (.xlsx)
                    </button>
                  </div>
                  <div className="max-h-56 overflow-auto divide-y divide-slate-100">
                    <table className="w-full text-left text-[11px]">
                      <thead className="bg-slate-50 text-slate-500 font-bold uppercase sticky top-0">
                        <tr>
                          <th className="px-3 py-2">Nama</th>
                          <th className="px-3 py-2">Email Login</th>
                          <th className="px-3 py-2">PIN Sementara</th>
                          <th className="px-3 py-2">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white">
                        {bulkAuthResults.map((r) => (
                          <tr key={r.id}>
                            <td className="px-3 py-1.5 font-semibold text-slate-800">{r.nama}</td>
                            <td className="px-3 py-1.5 text-slate-600">{r.email}</td>
                            <td className="px-3 py-1.5 font-mono font-bold text-emerald-700">
                              {r.tempPin}
                            </td>
                            <td className="px-3 py-1.5">
                              <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                                {r.action === "created" ? "Akun Baru" : "Reset PIN"}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 border-t bg-slate-50 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsBulkAuthModalOpen(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600"
              >
                Tutup
              </button>
              <button
                type="button"
                disabled={bulkAuthLoading}
                onClick={handleBulkActivateSubmit}
                className="px-4 py-1.5 rounded-lg text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 disabled:bg-slate-300"
              >
                {bulkAuthLoading ? "Memproses ke Server..." : "Proses Aktivasi Sekarang"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
