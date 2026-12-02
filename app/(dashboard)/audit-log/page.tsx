"use client"

import { useEffect, useMemo, useState } from "react"
import { History, RefreshCw, Search, ShieldAlert, FileJson } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { getAuditLogsAction } from "@/actions/koperasi"
import { useAuthStore } from "@/store/authStore"

type AuditLogRow = Awaited<ReturnType<typeof getAuditLogsAction>>[number]

function summarizeState(value: unknown): string {
  if (!value || typeof value !== "object") return "-"
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined && v !== null && v !== "")
    .slice(0, 5)
  if (entries.length === 0) return "-"
  return entries
    .map(([k, v]) => `${k}: ${typeof v === "object" ? JSON.stringify(v) : String(v)}`)
    .join(" • ")
}

export default function AuditLogPage() {
  const { user } = useAuthStore()
  const [logs, setLogs] = useState<AuditLogRow[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [entityFilter, setEntityFilter] = useState("ALL")

  const loadLogs = async () => {
    setLoading(true)
    try {
      const data = await getAuditLogsAction()
      setLogs(data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (user?.role === "admin") {
      void loadLogs()
    } else {
      setLoading(false)
    }
  }, [user?.role])

  const entities = useMemo(() => {
    const set = new Set(logs.map((l) => l.entity))
    return ["ALL", ...Array.from(set)]
  }, [logs])

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase()
    return logs.filter((l) => {
      if (entityFilter !== "ALL" && l.entity !== entityFilter) return false
      if (!q) return true
      return (
        l.action.toLowerCase().includes(q) ||
        l.entity.toLowerCase().includes(q) ||
        l.entity_id.toLowerCase().includes(q) ||
        summarizeState(l.after_state).toLowerCase().includes(q) ||
        summarizeState(l.before_state).toLowerCase().includes(q)
      )
    })
  }, [logs, search, entityFilter])

  if (user?.role === "member") {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] p-8 text-center space-y-3">
        <div className="h-12 w-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
          <ShieldAlert size={24} />
        </div>
        <h2 className="text-lg font-bold text-slate-900">Akses Terbatas</h2>
        <p className="text-xs text-slate-500 max-w-md">
          Log Audit hanya dapat diakses oleh Pengelola / Admin, GM, atau Owner properti.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <History size={20} className="text-emerald-600" />
            Audit Log Aktivitas Properti
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Rekam jejak permanen perubahan data anggota, pinjaman, kas, dan konfigurasi properti (150 aktivitas terbaru).
          </p>
        </div>

        <button
          onClick={loadLogs}
          disabled={loading}
          className="bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          Muat Ulang
        </button>
      </div>

      <Card className="border-slate-200/70 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50/60 flex flex-col sm:flex-row gap-3 justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari aksi, ID entitas, atau detail perubahan..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto">
            {entities.map((ent) => (
              <button
                key={ent}
                onClick={() => setEntityFilter(ent)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors shrink-0 ${
                  entityFilter === ent
                    ? "bg-slate-900 text-white"
                    : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
                }`}
              >
                {ent === "ALL" ? "Semua Entitas" : ent}
              </button>
            ))}
          </div>
        </div>

        <CardContent className="p-0">
          {loading ? (
            <div className="p-12 text-center text-xs text-slate-500">Memuat riwayat audit...</div>
          ) : filteredLogs.length === 0 ? (
            <div className="p-12 text-center space-y-2 text-slate-400">
              <FileJson size={28} className="mx-auto opacity-50" />
              <p className="text-xs font-medium text-slate-600">Belum ada catatan audit yang cocok.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 uppercase font-bold border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Waktu</th>
                    <th className="px-4 py-3">Entitas</th>
                    <th className="px-4 py-3">Aksi</th>
                    <th className="px-4 py-3">Ringkasan Perubahan</th>
                    <th className="px-4 py-3">Actor ID</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {filteredLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/70 align-top">
                      <td className="px-4 py-3 whitespace-nowrap text-slate-500 font-mono text-[11px]">
                        {new Date(log.created_at).toLocaleString("id-ID", {
                          dateStyle: "short",
                          timeStyle: "medium",
                        })}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-bold text-[10px]">
                          {log.entity}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-bold text-[10px]">
                          {log.action}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[11px] text-slate-700 space-y-1 max-w-md">
                        {log.before_state && (
                          <div className="text-rose-600/80 break-words">
                            <span className="font-bold">Sebelum:</span> {summarizeState(log.before_state)}
                          </div>
                        )}
                        <div className="text-slate-800 break-words">
                          <span className="font-bold text-emerald-700">Sesudah:</span>{" "}
                          {summarizeState(log.after_state)}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-[10px] text-slate-400 whitespace-nowrap">
                        {log.actor_id.slice(0, 8)}...
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
