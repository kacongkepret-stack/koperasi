"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ShieldCheck, Building2, CheckCircle2 } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { updateTenantSubscriptionAdminAction } from "@/actions/super-admin"
import { markInvoicePaidManualBySuperAdmin } from "@/actions/billing"
import { formatRupiah } from "@/lib/utils"

interface TenantRow {
  id: string
  name: string
  status: "ACTIVE" | "INACTIVE" | "EXPIRED" | "PAST_DUE"
  plan: string
  endsAt: string | null
  extraQuota: number
  propertyCount: number
  userCount: number
  properties: Array<{ id: string; name: string; memberCount: number; loanCount: number }>
  createdAt: string
}

interface InvoiceRow {
  id: string
  invoice_number: string
  tenantName: string
  amount: number
  status: string
  createdAt: string
}

export default function SuperAdminClient({
  tenants,
  invoices,
}: {
  tenants: TenantRow[]
  invoices: InvoiceRow[]
}) {
  const router = useRouter()
  const [busyId, setBusyId] = useState<string | null>(null)

  const handleExtend = async (t: TenantRow, days: number) => {
    setBusyId(t.id)
    try {
      await updateTenantSubscriptionAdminAction(t.id, t.plan, "ACTIVE", days)
      router.refresh()
    } finally {
      setBusyId(null)
    }
  }

  const handleMarkPaid = async (invoiceNumber: string) => {
    setBusyId(invoiceNumber)
    try {
      await markInvoicePaidManualBySuperAdmin(invoiceNumber)
      router.refresh()
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
          <ShieldCheck size={20} />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Super Admin Control Center</h1>
          <p className="text-xs text-slate-500">
            Monitoring seluruh Tenant, Properti Cabang, dan Pembayaran SaaS.
          </p>
        </div>
      </div>

      <Card className="border-slate-200">
        <CardHeader className="border-b border-slate-100 py-3 bg-slate-50/40">
          <CardTitle className="text-sm font-bold flex items-center gap-2">
            <Building2 size={16} /> Daftar Tenant Terdaftar ({tenants.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 text-[10px] uppercase">
              <tr>
                <th className="px-4 py-3">Organisasi / Tenant</th>
                <th className="px-4 py-3">Paket</th>
                <th className="px-4 py-3">Properti</th>
                <th className="px-4 py-3">Aktif Hingga</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Aksi Cepat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tenants.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="font-bold text-slate-900">{t.name}</div>
                    <div className="text-[10px] text-slate-400">
                      {t.properties.map((p) => `${p.name} (${p.memberCount} anggota)`).join(", ") || "Belum setup properti"}
                    </div>
                  </td>
                  <td className="px-4 py-3 font-semibold uppercase">{t.plan}</td>
                  <td className="px-4 py-3">{t.propertyCount} Unit</td>
                  <td className="px-4 py-3 text-slate-600">
                    {t.endsAt ? new Date(t.endsAt).toLocaleDateString("id-ID") : "-"}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        t.status === "ACTIVE"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-rose-100 text-rose-700"
                      }`}
                    >
                      {t.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button
                      onClick={() => handleExtend(t, 30)}
                      disabled={busyId === t.id}
                      className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[11px]"
                    >
                      +30 Hari
                    </button>
                    <button
                      onClick={() => handleExtend(t, 365)}
                      disabled={busyId === t.id}
                      className="px-2.5 py-1 rounded bg-slate-900 hover:bg-slate-800 text-white font-semibold text-[11px]"
                    >
                      +1 Tahun
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Card className="border-slate-200">
        <CardHeader className="border-b border-slate-100 py-3 bg-slate-50/40">
          <CardTitle className="text-sm font-bold">Semua Invoice Terbaru</CardTitle>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 text-[10px] uppercase">
              <tr>
                <th className="px-4 py-3">Invoice</th>
                <th className="px-4 py-3">Tenant</th>
                <th className="px-4 py-3">Nominal</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Konfirmasi Transfer</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-bold">{inv.invoice_number}</td>
                  <td className="px-4 py-3">{inv.tenantName}</td>
                  <td className="px-4 py-3 font-semibold">{formatRupiah(inv.amount)}</td>
                  <td className="px-4 py-3 font-bold">{inv.status}</td>
                  <td className="px-4 py-3 text-right">
                    {inv.status === "PENDING" ? (
                      <button
                        onClick={() => handleMarkPaid(inv.invoice_number)}
                        disabled={busyId === inv.invoice_number}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold text-[11px]"
                      >
                        <CheckCircle2 size={12} /> Tandai Lunas
                      </button>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  )
}
