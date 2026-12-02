"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowLeft, CheckCircle2, Sparkles } from "lucide-react"
import { PLANS, EXTRA_MEMBER_MONTHLY_RATE, EXTRA_MEMBER_ANNUAL_RATE } from "@/lib/plans"
import { formatRupiah } from "@/lib/utils"

export default function PricingPage() {
  const [cycle, setCycle] = useState<"monthly" | "annual">("monthly")

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-10">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3.5 py-2 rounded-full border border-slate-200"
          >
            <ArrowLeft size={14} /> Kembali ke Beranda
          </Link>
          <div className="flex items-center gap-2">
            <Link href="/login" className="text-xs font-bold text-slate-700 px-3 py-2">
              Masuk
            </Link>
            <Link
              href="/register"
              className="text-xs font-bold bg-emerald-600 text-white px-4 py-2 rounded-full hover:bg-emerald-700"
            >
              Daftar Trial
            </Link>
          </div>
        </div>

        <div className="text-center max-w-2xl mx-auto mb-10 space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold uppercase tracking-wider">
            <Sparkles size={13} /> Harga Transparan
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Pilih Paket KoperasiHub untuk Properti Anda
          </h1>
          <p className="text-sm text-slate-600">
            Hemat 2 bulan penuh dengan berlangganan tahunan. Butuh kuota tambahan? Hanya{" "}
            <strong>
              {formatRupiah(cycle === "annual" ? EXTRA_MEMBER_ANNUAL_RATE : EXTRA_MEMBER_MONTHLY_RATE)}
            </strong>{" "}
            per anggota ekstra ({cycle === "annual" ? "tahunan" : "bulanan"}).
          </p>

          <div className="inline-flex p-1 bg-white border border-slate-200 rounded-xl shadow-xs mt-4">
            <button
              onClick={() => setCycle("monthly")}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                cycle === "monthly" ? "bg-slate-900 text-white" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Bulanan
            </button>
            <button
              onClick={() => setCycle("annual")}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                cycle === "annual" ? "bg-emerald-600 text-white" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Tahunan (Gratis 2 Bulan)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {Object.values(PLANS).map((plan) => {
            const displayPrice = cycle === "annual" ? plan.annualPrice : plan.price
            return (
              <div
                key={plan.id}
                className={`bg-white rounded-2xl p-6 border flex flex-col justify-between ${
                  plan.popular
                    ? "border-emerald-500 ring-2 ring-emerald-500/20 shadow-xl"
                    : "border-slate-200 shadow-sm"
                }`}
              >
                <div>
                  <h2 className="text-lg font-bold text-slate-900">{plan.label}</h2>
                  <p className="text-xs text-slate-500 mt-1 mb-5">{plan.tagline}</p>

                  <div className="mb-5">
                    {displayPrice > 0 ? (
                      <>
                        <div className="text-3xl font-black text-slate-900">
                          {formatRupiah(displayPrice)}
                        </div>
                        <div className="text-xs text-slate-500">
                          per {cycle === "annual" ? "tahun" : "bulan"}
                        </div>
                      </>
                    ) : (
                      <div className="text-3xl font-black text-slate-900">Hubungi Sales</div>
                    )}
                  </div>

                  <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 text-xs font-semibold text-slate-700 mb-5 space-y-1">
                    <div>{plan.membersDesc}</div>
                    <div className="text-emerald-700">{plan.propertiesDesc}</div>
                  </div>

                  <ul className="space-y-2.5 mb-8">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2 text-xs text-slate-600">
                        <CheckCircle2 size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href="/register"
                  className={`w-full py-2.5 rounded-xl text-xs font-bold text-center transition-colors ${
                    plan.popular
                      ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                      : "bg-slate-900 hover:bg-slate-800 text-white"
                  }`}
                >
                  {plan.allowCheckout ? "Mulai Trial 14 Hari" : "Konsultasi Enterprise"}
                </Link>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
