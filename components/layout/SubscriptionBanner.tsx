"use client"

import Link from "next/link"
import { AlertTriangle, Clock, Sparkles } from "lucide-react"

interface SubscriptionBannerProps {
  daysRemaining: number
  isExpired: boolean
  plan: string
}

export default function SubscriptionBanner({
  daysRemaining,
  isExpired,
  plan,
}: SubscriptionBannerProps) {
  if (!isExpired && daysRemaining > 7) return null

  if (isExpired) {
    return (
      <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-rose-900 shadow-xs">
        <div className="flex items-start sm:items-center gap-2.5">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5 sm:mt-0" />
          <div className="text-xs">
            <span className="font-bold">Mode Baca Saja (Read-Only):</span> Masa aktif paket{" "}
            <span className="font-bold uppercase">{plan}</span> telah berakhir. Data tetap aman, silakan
            perpanjang langganan untuk kembali mencatat transaksi.
          </div>
        </div>
        <Link
          href="/subscription"
          className="shrink-0 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold px-3.5 py-1.5 rounded-lg transition-colors text-center"
        >
          Perpanjang Sekarang
        </Link>
      </div>
    )
  }

  return (
    <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-amber-900 shadow-xs">
      <div className="flex items-center gap-2.5 text-xs">
        <Clock className="w-4 h-4 text-amber-600 shrink-0" />
        <span>
          Masa aktif paket <strong className="uppercase">{plan}</strong> tersisa{" "}
          <strong>{Math.max(0, daysRemaining)} hari</strong>.
        </span>
      </div>
      <Link
        href="/subscription"
        className="shrink-0 inline-flex items-center justify-center gap-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors"
      >
        <Sparkles className="w-3.5 h-3.5" /> Kelola Langganan
      </Link>
    </div>
  )
}
