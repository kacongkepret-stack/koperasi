"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Crown, CheckCircle2, CreditCard, ExternalLink, Plus, Users, Building2 } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { PLANS, EXTRA_MEMBER_MONTHLY_RATE } from "@/lib/plans"
import { formatRupiah } from "@/lib/utils"
import { generateExtraMemberInvoice, generateInvoiceAndSnapToken } from "@/actions/billing"
import { toast } from "sonner"

interface SubscriptionData {
  tenantId: string
  tenantName: string
  status: string
  planKey: string
  planLabel: string
  endsAt: string
  daysRemaining: number
  isExpired: boolean
  baseMembers: number
  extraMembers: number
  maxMembers: number
  activeMembersCount: number
  maxProperties: number
  propertiesCount: number
  invoices: Array<{
    id: string
    invoice_number: string
    amount: number
    status: string
    midtrans_url: string | null
    createdAt: string
  }>
}

export default function SubscriptionClient({ initialData }: { initialData: SubscriptionData }) {
  const router = useRouter()
  const [cycle, setCycle] = useState<"monthly" | "annual">("monthly")
  const [extraQuotaInput, setExtraQuotaInput] = useState(0)
  const [addonMembers, setAddonMembers] = useState(10)
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null)
  const [loadingAddon, setLoadingAddon] = useState(false)

  const handleCheckout = async (planId: string) => {
    setLoadingPlan(planId)
    try {
      const res = await generateInvoiceAndSnapToken(planId, cycle, extraQuotaInput)
      if (res.invoice_number) {
        if (res.error) toast.warning(res.error)
        router.push(`/invoice/${res.invoice_number}`)
        router.refresh()
      } else {
        toast.error(res.error || "Gagal membuat invoice.")
      }
    } finally {
      setLoadingPlan(null)
    }
  }

  const handleAddonCheckout = async () => {
    setLoadingAddon(true)
    try {
      const res = await generateExtraMemberInvoice(addonMembers)
      if (res.invoice_number) {
        if (res.error) toast.warning(res.error)
        router.push(`/invoice/${res.invoice_number}`)
        router.refresh()
      } else {
        toast.error(res.error || "Gagal membuat invoice add-on.")
      }
    } finally {
      setLoadingAddon(false)
    }
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Langganan & Billing SaaS</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Kelola paket berlangganan <strong>{initialData.tenantName}</strong>, kuota anggota, dan riwayat invoice.
        </p>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-slate-200">
          <CardContent className="p-5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase text-slate-400">Paket Aktif</span>
              <Crown size={16} className="text-emerald-600" />
            </div>
            <div className="text-2xl font-black text-slate-900">{initialData.planLabel}</div>
            <div className="text-xs text-slate-500">
              {initialData.isExpired ? (
                <span className="text-rose-600 font-bold">Kedaluwarsa</span>
              ) : (
                <span>
                  Aktif s.d.{" "}
                  <strong>{new Date(initialData.endsAt).toLocaleDateString("id-ID")}</strong> (
                  {initialData.daysRemaining} hari)
                </span>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardContent className="p-5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase text-slate-400">Kuota Anggota</span>
              <Users size={16} className="text-indigo-600" />
            </div>
            <div className="text-2xl font-black text-slate-900">
              {initialData.activeMembersCount}{" "}
              <span className="text-sm font-medium text-slate-400">
                / {initialData.maxMembers >= 999999 ? "∞" : initialData.maxMembers}
              </span>
            </div>
            <div className="text-xs text-slate-500">
              Dasar: {initialData.baseMembers} + Ekstra: {initialData.extraMembers}
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardContent className="p-5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase text-slate-400">Kuota Properti</span>
              <Building2 size={16} className="text-blue-600" />
            </div>
            <div className="text-2xl font-black text-slate-900">
              {initialData.propertiesCount}{" "}
              <span className="text-sm font-medium text-slate-400">
                / {initialData.maxProperties >= 9999 ? "∞" : initialData.maxProperties}
              </span>
            </div>
            <div className="text-xs text-slate-500">Unit koperasi / cabang hotel aktif</div>
          </CardContent>
        </Card>
      </div>

      {/* Add-on Extra Member */}
      <Card className="border-slate-200">
        <CardHeader className="border-b border-slate-100 py-3 bg-slate-50/40">
          <CardTitle className="text-sm font-bold flex items-center gap-2">
            <Plus size={16} className="text-emerald-600" /> Tambah Kuota Anggota Ekstra (Prorata)
          </CardTitle>
        </CardHeader>
        <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-xs text-slate-600 space-y-1">
            <p>
              Butuh kapasitas anggota tambahan tanpa harus naik paket? Biaya{" "}
              <strong>{formatRupiah(EXTRA_MEMBER_MONTHLY_RATE)}/anggota/bulan</strong> dihitung prorata sisa hari aktif.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <input
              type="number"
              min={1}
              value={addonMembers}
              onChange={(e) => setAddonMembers(Math.max(1, Number(e.target.value)))}
              className="w-24 px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
            <button
              onClick={handleAddonCheckout}
              disabled={loadingAddon}
              className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-lg text-xs font-bold"
            >
              {loadingAddon ? "Memproses..." : "Beli Kuota Ekstra"}
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Plans Upgrade */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-bold text-slate-900">Pilih / Perpanjang Paket</h2>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-slate-500">Ekstra Anggota:</span>
              <input
                type="number"
                min={0}
                value={extraQuotaInput}
                onChange={(e) => setExtraQuotaInput(Math.max(0, Number(e.target.value)))}
                className="w-16 px-2 py-1 border border-slate-200 rounded text-xs"
              />
            </div>
            <div className="inline-flex p-1 bg-white border border-slate-200 rounded-lg">
              <button
                onClick={() => setCycle("monthly")}
                className={`px-3 py-1 rounded text-xs font-bold ${
                  cycle === "monthly" ? "bg-slate-900 text-white" : "text-slate-500"
                }`}
              >
                Bulanan
              </button>
              <button
                onClick={() => setCycle("annual")}
                className={`px-3 py-1 rounded text-xs font-bold ${
                  cycle === "annual" ? "bg-emerald-600 text-white" : "text-slate-500"
                }`}
              >
                Tahunan (Hemat 2 Bln)
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {Object.values(PLANS)
            .filter((p) => p.allowCheckout)
            .map((p) => {
            const price = cycle === "annual" ? p.annualPrice : p.price
            const isCurrent = p.id === initialData.planKey
            return (
              <Card
                key={p.id}
                className={`flex flex-col justify-between ${
                  isCurrent ? "border-emerald-500 ring-2 ring-emerald-500/20" : "border-slate-200"
                }`}
              >
                <CardContent className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-slate-900">{p.label}</h3>
                      {isCurrent && (
                        <span className="text-[10px] font-bold bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">
                          Saat Ini
                        </span>
                      )}
                    </div>
                    <div className="mt-2">
                      {price > 0 ? (
                        <div className="text-xl font-black text-slate-900">
                          {formatRupiah(price)}
                          <span className="text-xs font-normal text-slate-500">
                            /{cycle === "annual" ? "thn" : "bln"}
                          </span>
                        </div>
                      ) : (
                        <div className="text-xl font-black text-slate-900">Custom</div>
                      )}
                    </div>
                    <div className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 rounded-lg p-2 mt-3 space-y-0.5">
                      <div>{p.membersDesc}</div>
                      <div>{p.propertiesDesc}</div>
                    </div>
                    <ul className="mt-3 space-y-1.5">
                      {p.features.slice(0, 4).map((f) => (
                        <li key={f} className="text-[11px] text-slate-600 flex items-start gap-1.5">
                          <CheckCircle2 size={12} className="text-emerald-600 shrink-0 mt-0.5" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {p.allowCheckout ? (
                    <button
                      onClick={() => handleCheckout(p.id)}
                      disabled={loadingPlan === p.id}
                      className="w-full py-2 rounded-lg text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white flex items-center justify-center gap-1.5"
                    >
                      <CreditCard size={13} />
                      {loadingPlan === p.id ? "Membuat Invoice..." : isCurrent ? "Perpanjang" : "Pilih Paket"}
                    </button>
                  ) : (
                    <a
                      href="mailto:sales@koperasihub.id"
                      className="w-full py-2 rounded-lg text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200 text-center"
                    >
                      Hubungi Sales
                    </a>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>

      {/* Invoice History */}
      <Card className="border-slate-200">
        <CardHeader className="border-b border-slate-100 py-3 bg-slate-50/40">
          <CardTitle className="text-sm font-bold">Riwayat Tagihan / Invoice</CardTitle>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 text-[10px] uppercase">
              <tr>
                <th className="px-4 py-3">No. Invoice</th>
                <th className="px-4 py-3">Tanggal</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {initialData.invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-bold text-slate-900">{inv.invoice_number}</td>
                  <td className="px-4 py-3 text-slate-500">
                    {new Date(inv.createdAt).toLocaleDateString("id-ID")}
                  </td>
                  <td className="px-4 py-3 font-semibold">{formatRupiah(inv.amount)}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        inv.status === "PAID"
                          ? "bg-emerald-100 text-emerald-700"
                          : inv.status === "PENDING"
                          ? "bg-amber-100 text-amber-700"
                          : "bg-rose-100 text-rose-700"
                      }`}
                    >
                      {inv.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/invoice/${inv.invoice_number}`}
                      className="inline-flex items-center gap-1 text-emerald-700 hover:underline font-semibold"
                    >
                      Detail <ExternalLink size={12} />
                    </Link>
                  </td>
                </tr>
              ))}
              {initialData.invoices.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                    Belum ada invoice tercatat.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  )
}
