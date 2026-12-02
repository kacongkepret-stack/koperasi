"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Building2, CheckCircle2, Plus, X, ArrowRightLeft, Users, Wallet, Pencil, Trash2 } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { createPropertyAction, updatePropertyByIdAction, archivePropertyAction } from "@/actions/property"
import { setTenantCookie } from "@/actions/tenant"
import { formatRupiah } from "@/lib/utils"
import { toast } from "sonner"
import { useConfirm } from "@/components/providers/ConfirmDialogProvider"

interface PropertyItem {
  id: string
  name: string
  code: string
  address: string
  phone: string
  logo_url: string
  simpananWajibBulanan: number
  bungaPinjaman: number
  memberCount: number
  loanCount: number
}

export default function PropertiesClient({
  properties,
  activePropertyId,
  maxProperties,
  planLabel,
}: {
  properties: PropertyItem[]
  activePropertyId: string
  maxProperties: number
  planLabel: string
}) {
  const router = useRouter()
  const confirm = useConfirm()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [editingProp, setEditingProp] = useState<PropertyItem | null>(null)
  const [editForm, setEditForm] = useState({ name: "", code: "", address: "", phone: "" })
  const [savingEdit, setSavingEdit] = useState(false)
  const [form, setForm] = useState({
    name: "",
    code: "",
    address: "",
    phone: "",
    simpanan_wajib_bulanan: 100000,
    bunga_pinjaman: 1.0,
  })

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await createPropertyAction(form)
      if (!res.success) {
        toast.error(res.error || "Gagal membuat properti baru.")
      } else {
        toast.success(`Properti cabang "${form.name}" berhasil ditambahkan!`)
        setIsModalOpen(false)
        setForm({
          name: "",
          code: "",
          address: "",
          phone: "",
          simpanan_wajib_bulanan: 100000,
          bunga_pinjaman: 1.0,
        })
        router.refresh()
      }
    } finally {
      setLoading(false)
    }
  }

  const handleOpenEdit = (prop: PropertyItem) => {
    setEditingProp(prop)
    setEditForm({
      name: prop.name,
      code: prop.code || "",
      address: prop.address || "",
      phone: prop.phone || "",
    })
  }

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingProp) return
    setSavingEdit(true)
    try {
      const res = await updatePropertyByIdAction(editingProp.id, editForm)
      if (!res.success) {
        toast.error(res.error || "Gagal memperbarui properti.")
      } else {
        toast.success(`Profil "${editForm.name}" diperbarui.`)
        setEditingProp(null)
        router.refresh()
      }
    } finally {
      setSavingEdit(false)
    }
  }

  const handleArchive = async (prop: PropertyItem) => {
    const ok = await confirm({
      title: `Arsipkan Cabang "${prop.name}"?`,
      description:
        "Cabang yang diarsipkan akan disembunyikan dari daftar aktif. Pastikan cabang ini bukan cabang utama/aktif atau sudah kosong anggota aktif.",
      confirmLabel: "Ya, Arsipkan",
      variant: "danger",
    })
    if (!ok) return

    const res = await archivePropertyAction(prop.id)
    if (!res.success) {
      toast.error(res.error || "Gagal mengarsipkan cabang.")
    } else {
      toast.success(`Cabang "${prop.name}" telah diarsipkan.`)
      router.refresh()
    }
  }

  const handleSwitch = async (id: string) => {
    await setTenantCookie(id)
    router.push("/dashboard")
    router.refresh()
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Kelola Cabang & Properti
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Paket <strong className="uppercase">{planLabel}</strong>: terpakai{" "}
            <strong>
              {properties.length} / {maxProperties >= 9999 ? "Unlimited" : maxProperties}
            </strong>{" "}
            properti.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-xs font-bold shadow-sm flex items-center gap-1.5"
        >
          <Plus size={15} /> Tambah Properti Cabang
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {properties.map((prop) => {
          const isActive = prop.id === activePropertyId
          return (
            <Card
              key={prop.id}
              className={`transition-all ${
                isActive ? "border-emerald-500 ring-2 ring-emerald-500/20" : "border-slate-200"
              }`}
            >
              <CardContent className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-11 w-11 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0 overflow-hidden">
                      <img
                        src={prop.logo_url || "/Logo.png"}
                        alt={prop.name}
                        className="w-full h-full object-contain p-1"
                      />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-slate-900 truncate">{prop.name}</h3>
                      <p className="text-[11px] text-slate-500 truncate">
                        {prop.code || "Tanpa Kode"} {prop.address ? `• ${prop.address}` : ""}
                      </p>
                    </div>
                  </div>
                  {isActive && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold shrink-0">
                      <CheckCircle2 size={11} /> Aktif
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 rounded-xl p-3 border border-slate-100">
                  <div>
                    <span className="text-[10px] text-slate-400 flex items-center gap-1">
                      <Users size={11} /> Anggota
                    </span>
                    <span className="font-bold text-slate-800">{prop.memberCount} Orang</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 flex items-center gap-1">
                      <Wallet size={11} /> Iuran Wajib
                    </span>
                    <span className="font-bold text-slate-800">
                      {formatRupiah(prop.simpananWajibBulanan)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleSwitch(prop.id)}
                    disabled={isActive}
                    className={`flex-1 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                      isActive
                        ? "bg-slate-100 text-slate-400 cursor-default"
                        : "bg-slate-900 hover:bg-slate-800 text-white"
                    }`}
                  >
                    <ArrowRightLeft size={13} />
                    {isActive ? "Sedang Dibuka" : "Masuk ke Properti Ini"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(prop)}
                    title="Edit Info Cabang"
                    className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                  >
                    <Pencil size={14} />
                  </button>
                  {!isActive && properties.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleArchive(prop)}
                      title="Arsipkan Cabang"
                      className="p-2 rounded-lg border border-rose-200 text-rose-500 hover:bg-rose-50 transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <div className="flex items-center gap-2">
                <Building2 size={16} className="text-emerald-600" />
                <h2 className="text-sm font-bold text-slate-900">Tambah Properti Cabang Baru</h2>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreate} className="p-5 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Nama Properti / Koperasi *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Contoh: Koperasi Hotel Ubud Resort"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Kode Cabang</label>
                  <input
                    type="text"
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value })}
                    placeholder="UBD-02"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">No. Telepon</label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="0361-xxxxxx"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Iuran Wajib / Bln</label>
                  <input
                    type="number"
                    value={form.simpanan_wajib_bulanan}
                    onChange={(e) =>
                      setForm({ ...form, simpanan_wajib_bulanan: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Bunga Pinjaman (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={form.bunga_pinjaman}
                    onChange={(e) => setForm({ ...form, bunga_pinjaman: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Alamat</label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="Jl. Raya Ubud, Gianyar"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                >
                  {loading ? "Menyimpan..." : "Buat Properti"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingProp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <div className="flex items-center gap-2">
                <Pencil size={15} className="text-emerald-600" />
                <h2 className="text-sm font-bold text-slate-900">Edit Info Cabang</h2>
              </div>
              <button
                onClick={() => setEditingProp(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-5 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Nama Properti / Koperasi *</label>
                <input
                  type="text"
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Kode Cabang</label>
                  <input
                    type="text"
                    value={editForm.code}
                    onChange={(e) => setEditForm({ ...editForm, code: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">No. Telepon</label>
                  <input
                    type="text"
                    value={editForm.phone}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Alamat</label>
                <input
                  type="text"
                  value={editForm.address}
                  onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingProp(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-4 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
                >
                  {savingEdit ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
