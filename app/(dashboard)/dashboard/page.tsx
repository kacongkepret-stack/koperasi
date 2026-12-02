"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { formatRupiah, cn } from "@/lib/utils"
import {
  ArrowUpRight,
  ArrowDownRight,
  Wallet,
  Users,
  CreditCard,
  PiggyBank,
  CheckCircle,
  TrendingUp,
  Activity,
} from "lucide-react"
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts"
import { useAuthStore } from "@/store/authStore"
import { useSettingsStore } from "@/store/settingsStore"
import { useLoanStore } from "@/store/loanStore"
import { useMemberStore } from "@/store/memberStore"
import { useTransactionStore } from "@/store/transactionStore"
import { createClient } from "@/lib/supabase/client"
import { PasswordInput } from "@/components/ui/password-input"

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

export default function DashboardPage() {
  const { user } = useAuthStore()
  const { loans } = useLoanStore()
  const { members } = useMemberStore()
  const { transactions } = useTransactionStore()
  const { companyName, historicalLaba, modalPerusahaan } = useSettingsStore()

  if (user?.role === "member") {
    return <MemberDashboard />
  }

  const activeLoans = loans.filter((l) => l.status === "Approved")
  const currentYear = new Date().getFullYear()
  const totalLabaTahunan = BULAN_NAMES.reduce((acc, bulan) => {
    const key = `${currentYear}-${bulan}`
    return acc + (historicalLaba?.[key] || 0)
  }, 0)
  const shuBersih = totalLabaTahunan * 0.95

  const simpananTerkumpul = members.reduce((a, b) => a + b.saldo_pokok + b.saldo_wajib, 0)
  const pinjamanAktif = activeLoans.reduce((a, l) => {
    const pokokPerBulan = l.nominal / l.tenor
    const sisaHutang = pokokPerBulan * (l.tenor - l.cicilan_ke)
    return a + sisaHutang
  }, 0)
  const totalAset = simpananTerkumpul + (modalPerusahaan || 0) + shuBersih

  const activeMembers = members.filter((m) => m.status === "Aktif")
  const totalAnggota = activeMembers.length
  const recentLoansList = [...loans]
    .sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime())
    .slice(0, 5)

  // Real cashflow chart from actual Transaction ledger + historicalLaba fallback for pre-system months
  const chartData = BULAN_NAMES.map((bulan, idx) => {
    const monthTxs = transactions.filter((t) => {
      const d = new Date(t.created_at)
      return d.getFullYear() === currentYear && d.getMonth() === idx
    })

    const isOutflow = (tipe: string) =>
      tipe === "PENCAIRAN_PINJAMAN" || tipe === "PENCAIRAN_SHU" || tipe === "PENGELUARAN_OPERASIONAL"

    const txMasuk = monthTxs
      .filter((t) => !isOutflow(t.tipe))
      .reduce((acc, t) => acc + t.nominal, 0)
    const txKeluar = monthTxs
      .filter((t) => isOutflow(t.tipe))
      .reduce((acc, t) => acc + t.nominal, 0)

    const histVal = historicalLaba?.[`${currentYear}-${bulan}`] || 0
    return {
      name: bulan.slice(0, 3),
      masuk: txMasuk > 0 ? txMasuk : histVal,
      keluar: txKeluar,
    }
  })

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Dashboard Overview</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Ringkasan performa finansial <strong>{companyName}</strong> tahun {currentYear}.
        </p>
      </div>

      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Aset (Estimasi)"
          value={totalAset}
          icon={Wallet}
          iconColor="text-emerald-600"
          iconBg="bg-emerald-100/50"
        />
        <StatCard
          title="Pinjaman Aktif"
          value={pinjamanAktif}
          icon={CreditCard}
          iconColor="text-blue-600"
          iconBg="bg-blue-100/50"
        />
        <StatCard
          title="Simpanan Terkumpul"
          value={simpananTerkumpul}
          icon={Users}
          iconColor="text-indigo-600"
          iconBg="bg-indigo-100/50"
        />
        <StatCard
          title="Estimasi Total SHU"
          value={shuBersih}
          icon={PiggyBank}
          iconColor="text-amber-600"
          iconBg="bg-amber-100/50"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="col-span-1 lg:col-span-2 shadow-sm border-slate-200/60 overflow-hidden bg-white">
          <CardHeader className="border-b border-slate-100/50 py-4">
            <div className="flex justify-between items-center">
              <CardTitle className="text-base font-bold text-slate-800 flex items-center gap-2">
                <Activity size={18} className="text-emerald-600" />
                Arus Kas &amp; Laba Riil ({currentYear})
              </CardTitle>
              <div className="flex gap-4 text-xs font-semibold">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>Pemasukan / Laba
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-400"></span>Pengeluaran
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-4 h-[350px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorMasuk" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorKeluar" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "#64748b" }}
                  dy={10}
                />
                <YAxis hide={true} />
                <Tooltip
                  contentStyle={{
                    borderRadius: "8px",
                    border: "none",
                    boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                  }}
                  formatter={(value: number) => formatRupiah(value)}
                />
                <Area
                  type="monotone"
                  dataKey="masuk"
                  stroke="#10b981"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#colorMasuk)"
                />
                <Area
                  type="monotone"
                  dataKey="keluar"
                  stroke="#f43f5e"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#colorKeluar)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <div className="col-span-1 flex flex-col gap-6">
          <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950 shadow-lg border border-slate-700 p-6 flex flex-col justify-between group h-full">
            <div className="absolute top-0 right-0 -mr-8 -mt-8 opacity-10 text-emerald-400 pointer-events-none transform group-hover:scale-110 transition-transform duration-700">
              <TrendingUp size={150} strokeWidth={1} />
            </div>

            <div className="relative z-10 space-y-1 border-l-4 border-emerald-500 pl-4 mb-8">
              <p className="text-emerald-400 font-bold uppercase tracking-[0.1em] text-[10px]">
                Total Anggota Aktif
              </p>
              <h2 className="text-white text-3xl font-black tracking-tight">
                {totalAnggota} <span className="text-sm font-medium text-slate-400">Orang</span>
              </h2>
            </div>

            <div className="relative z-10 text-left bg-black/20 p-4 rounded-lg border border-white/5 backdrop-blur-sm space-y-1">
              <p className="text-slate-400 text-[10px] font-bold uppercase">
                Total Laba Bunga ({currentYear})
              </p>
              <span className="block text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 to-teal-200 drop-shadow-sm tracking-tight">
                {formatRupiah(totalLabaTahunan)}
              </span>
            </div>
          </div>

          <Card className="shadow-sm border-slate-200/60 flex flex-col">
            <CardHeader className="border-b border-slate-100/50 bg-slate-50/30 py-3">
              <CardTitle className="text-sm font-semibold flex items-center justify-between">
                Pengajuan Pinjaman Terbaru
                <span className="text-[10px] font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100">
                  Live
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 overflow-auto max-h-[170px]">
              <div className="divide-y divide-slate-100">
                {recentLoansList.map((loan) => (
                  <div
                    key={loan.id}
                    className="p-3 hover:bg-slate-50 transition-colors flex items-center justify-between"
                  >
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs font-bold text-slate-800">{loan.nama}</span>
                      <span className="text-[11px] font-medium text-slate-500">
                        {formatRupiah(loan.nominal)}
                      </span>
                    </div>
                    <div
                      className={cn(
                        "px-2 py-0.5 rounded-md text-[10px] font-bold border",
                        loan.status === "Pending"
                          ? "bg-amber-50 text-amber-600 border-amber-100"
                          : loan.status === "Lunas"
                          ? "bg-slate-100 text-slate-600 border-slate-200"
                          : "bg-emerald-50 text-emerald-600 border-emerald-100"
                      )}
                    >
                      {loan.status}
                    </div>
                  </div>
                ))}
                {recentLoansList.length === 0 && (
                  <div className="p-4 text-center text-xs text-slate-500">
                    Belum ada pengajuan pinjaman.
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

function MemberDashboard() {
  const { user } = useAuthStore()
  const { historicalLaba, modalPerusahaan, companyName } = useSettingsStore()
  const { loans } = useLoanStore()
  const { members } = useMemberStore()

  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false)
  const [newPassword, setNewPassword] = useState("")
  const [savingPwd, setSavingPwd] = useState(false)

  const myMemberData = members.find(
    (m) => m.id === user?.memberId || (Boolean(user?.nik) && m.nik === user?.nik)
  )
  const myLoan = loans.find(
    (l) => (l.member_id === myMemberData?.id || l.nama === user?.nama) && l.status === "Approved"
  )

  const globalSimpananTerkumpul = members.reduce((acc, m) => acc + m.saldo_pokok + m.saldo_wajib, 0)
  const globalPinjaman = loans
    .filter((l) => l.status === "Approved")
    .reduce((acc, l) => acc + (l.nominal / l.tenor) * (l.tenor - l.cicilan_ke), 0)

  const currentYear = new Date().getFullYear()
  const totalLabaTahunan = BULAN_NAMES.reduce((acc, bulan) => {
    const key = `${currentYear}-${bulan}`
    return acc + (historicalLaba?.[key] || 0)
  }, 0)
  const shuBersih = totalLabaTahunan * 0.95

  const activeMembersCount = members.filter((m) => m.status === "Aktif").length
  const myTotalTabungan = myMemberData ? myMemberData.saldo_pokok + myMemberData.saldo_wajib : 0
  const myEstimasiSHU =
    myMemberData?.status === "Aktif" && activeMembersCount > 0 ? shuBersih / activeMembersCount : 0
  const globalTotalAset = globalSimpananTerkumpul + (modalPerusahaan || 0) + shuBersih

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingPwd(true)
    try {
      const supabase = createClient()
      const { error } = await supabase.auth.updateUser({ password: newPassword })
      if (error) {
        toast.error(error.message)
      } else {
        toast.success("Password berhasil diperbarui!")
        setIsPasswordModalOpen(false)
        setNewPassword("")
      }
    } finally {
      setSavingPwd(false)
    }
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="bg-gradient-to-r from-emerald-600 to-teal-700 rounded-xl p-6 text-white shadow-sm border border-emerald-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Selamat Datang, {user?.nama}</h1>
          <p className="text-emerald-100 text-xs mt-1">
            {companyName} • ID: {user?.nik}
          </p>
        </div>
        <button
          onClick={() => setIsPasswordModalOpen(true)}
          className="bg-white/20 hover:bg-white/30 backdrop-blur-sm text-white border border-white/30 px-3 py-1.5 rounded-md text-xs font-semibold shadow-sm transition-all"
        >
          Ganti Password
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="shadow-sm border-slate-200/60">
          <CardHeader className="border-b border-slate-100/50 bg-slate-50/30 py-3">
            <CardTitle className="text-sm font-semibold flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Wallet size={16} className="text-emerald-600" /> Total Simpanan Saya
              </span>
              <span className="text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded text-[10px]">
                Est. SHU {currentYear}: {formatRupiah(myEstimasiSHU)}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5">
            <div className="text-3xl font-bold text-slate-900 tracking-tight">
              {formatRupiah(myTotalTabungan)}
            </div>
            <div className="flex items-center gap-4 mt-4 pt-4 border-t border-slate-100 text-xs">
              <div>
                <span className="text-slate-500 block mb-0.5">SHU Lama</span>
                <span className="font-semibold text-slate-900">
                  {formatRupiah(myMemberData?.saldo_shu || 0)}
                </span>
              </div>
              <div className="w-px h-6 bg-slate-200" />
              <div>
                <span className="text-slate-500 block mb-0.5">Total SHU</span>
                <span className="font-bold text-blue-600">
                  {formatRupiah((myMemberData?.saldo_shu || 0) + myEstimasiSHU)}
                </span>
              </div>
              <div className="w-px h-6 bg-slate-200" />
              <div>
                <span className="text-slate-500 block mb-0.5">Total Aset Saya</span>
                <span className="font-bold text-emerald-700">
                  {formatRupiah(myTotalTabungan + (myMemberData?.saldo_shu || 0) + myEstimasiSHU)}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-slate-200/60">
          <CardHeader className="border-b border-slate-100/50 bg-slate-50/30 py-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <CreditCard size={16} className="text-emerald-600" /> Status Pinjaman
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5">
            {myLoan ? (
              <>
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <div className="text-2xl font-bold text-slate-900 tracking-tight">
                      {formatRupiah(
                        (myLoan.nominal / myLoan.tenor) * (myLoan.tenor - myLoan.cicilan_ke)
                      )}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">Sisa Hutang Berjalan</div>
                  </div>
                  <div className="text-right">
                    <div className="bg-amber-50 text-amber-600 text-[10px] font-semibold px-2 py-0.5 rounded border border-amber-100 mb-1 inline-block">
                      Sisa {myLoan.tenor - myLoan.cicilan_ke} Bulan
                    </div>
                    <div className="text-[10px] text-slate-400 block">
                      Total Plafon: {formatRupiah(myLoan.nominal)}
                    </div>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-slate-500">
                      Progress ({Math.round((myLoan.cicilan_ke / myLoan.tenor) * 100)}%)
                    </span>
                    <span className="text-slate-900">
                      Ke-{myLoan.cicilan_ke} dari {myLoan.tenor}
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-emerald-500 h-full rounded-full transition-all"
                      style={{ width: `${(myLoan.cicilan_ke / myLoan.tenor) * 100}%` }}
                    />
                  </div>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center py-4 text-slate-400">
                <CheckCircle size={32} className="mb-2 text-emerald-500/50" />
                <p className="text-sm font-medium text-slate-600">Tidak ada pinjaman aktif.</p>
                <p className="text-xs">Keuangan Anda sehat!</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="pt-2">
        <h2 className="text-sm font-bold text-slate-900 mb-3">Transparansi Koperasi</h2>
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white border border-slate-200 rounded-lg p-4 flex items-center justify-between shadow-sm">
            <div>
              <p className="text-[10px] font-semibold text-slate-500 uppercase">
                Total Aset (Estimasi)
              </p>
              <p className="font-bold text-slate-900">{formatRupiah(globalTotalAset)}</p>
            </div>
            <Users size={18} className="text-slate-300" />
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-4 flex items-center justify-between shadow-sm">
            <div>
              <p className="text-[10px] font-semibold text-slate-500 uppercase">
                Total Uang Beredar (Pinjaman)
              </p>
              <p className="font-bold text-emerald-600">{formatRupiah(globalPinjaman)}</p>
            </div>
            <ArrowUpRight size={18} className="text-slate-300" />
          </div>
        </div>
      </div>

      {isPasswordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h2 className="text-sm font-bold text-slate-900">Ganti Password</h2>
              <button
                onClick={() => setIsPasswordModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handlePasswordChange} className="p-5 space-y-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-slate-700 uppercase">
                  Password Baru
                </label>
                <PasswordInput
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  showLockIcon={false}
                  className="rounded-md bg-white py-2"
                  placeholder="Minimal 8 karakter"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsPasswordModalOpen(false)}
                  className="px-3 py-1.5 rounded-md text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingPwd}
                  className="px-3 py-1.5 rounded-md text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700"
                >
                  {savingPwd ? "Menyimpan..." : "Simpan Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

function StatCard({
  title,
  value,
  trend,
  isPercentage,
  trendInverted,
  icon: Icon,
  iconColor,
  iconBg,
}: {
  title: string
  value: number
  trend?: number
  isPercentage?: boolean
  trendInverted?: boolean
  icon: React.ElementType
  iconColor: string
  iconBg: string
}) {
  const isPositive = (trend || 0) > 0
  const isGood = trendInverted ? !isPositive : isPositive

  return (
    <Card className="relative overflow-hidden group transition-all hover:border-slate-300">
      <CardContent className="p-4">
        <div className="flex justify-between items-start">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              {title}
            </p>
            <p className="text-xl font-black text-slate-900 tracking-tight">
              {isPercentage ? `${value.toFixed(1)}%` : formatRupiah(value)}
            </p>
          </div>
          <div
            className={cn(
              "p-2 rounded-xl transition-transform group-hover:scale-105 shrink-0",
              iconBg,
              iconColor
            )}
          >
            <Icon size={20} strokeWidth={2.5} />
          </div>
        </div>
        {trend !== undefined && (
          <div className="mt-3 flex items-center text-[11px]">
            <span
              className={cn(
                "flex items-center font-semibold gap-0.5",
                isGood ? "text-emerald-600" : "text-rose-600"
              )}
            >
              {isPositive ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
              {Math.abs(trend)}%
            </span>
            <span className="text-slate-400 ml-1.5">dari bulan lalu</span>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
