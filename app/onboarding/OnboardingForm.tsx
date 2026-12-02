"use client"

import { useState } from "react"
import { Compass, ShieldCheck, Upload } from "lucide-react"
import { submitOnboardingAction } from "./actions"

export default function OnboardingForm({
  initialPropertyName,
  error,
}: {
  initialPropertyName: string
  error?: string
}) {
  const [logoBase64, setLogoBase64] = useState("")

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === "string") setLogoBase64(reader.result)
    }
    reader.readAsDataURL(file)
  }

  return (
    <form action={submitOnboardingAction} className="space-y-5">
      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700 font-medium">
          {error}
        </div>
      )}

      <input type="hidden" name="logoBase64" value={logoBase64} />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700">Nama Koperasi / Properti *</label>
          <input
            name="propertyName"
            type="text"
            required
            defaultValue={initialPropertyName}
            placeholder="Contoh: Koperasi Hotel Grand Santhi"
            className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700">Kode Unit / Singkatan</label>
          <input
            name="code"
            type="text"
            placeholder="Contoh: TGS-DPS"
            className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700">Simpanan Wajib / Bulan (Rp)</label>
          <input
            name="simpananWajib"
            type="number"
            defaultValue={100000}
            min={0}
            className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700">Bunga Pinjaman Reguler (%)</label>
          <input
            name="bungaPinjaman"
            type="number"
            step="0.1"
            defaultValue={1.0}
            min={0}
            className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700">Alamat Properti</label>
          <textarea
            name="address"
            rows={3}
            placeholder="Jl. Patih Jelantik No. 123, Denpasar"
            className="w-full p-3 text-sm border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 resize-none"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700">Logo Properti (Opsional)</label>
          <label className="flex flex-col items-center justify-center h-[86px] border-2 border-dashed border-slate-200 rounded-xl bg-slate-50/50 hover:bg-slate-50 cursor-pointer transition-colors px-3">
            {logoBase64 ? (
              <img src={logoBase64} alt="Preview" className="h-14 object-contain" />
            ) : (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Upload size={16} /> Unggah PNG / JPG / WebP
              </div>
            )}
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleFileChange} className="hidden" />
          </label>
        </div>
      </div>

      <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Data terenkripsi & terisolasi per properti</span>
        </div>
        <button
          type="submit"
          className="w-full sm:w-auto px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md flex items-center justify-center gap-2 transition-all"
        >
          Buat Workspace Koperasi <Compass size={15} />
        </button>
      </div>
    </form>
  )
}
