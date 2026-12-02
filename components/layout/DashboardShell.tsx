"use client"

import { useState, useRef, useEffect } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  LayoutDashboard,
  Users,
  Wallet,
  CreditCard,
  FileText,
  ChevronLeft,
  ChevronRight,
  Building2,
  LogOut,
  Settings,
  Eye,
  EyeOff,
  Menu,
  ChevronDown,
  Check,
  Crown,
  ShieldCheck,
  Plus,
  History,
} from "lucide-react"
import { useUIStore } from "@/store/uiStore"
import { useAuthStore, type SaaSRole } from "@/store/authStore"
import { setTenantCookie } from "@/actions/tenant"
import { cn } from "@/lib/utils"
import SubscriptionBanner from "./SubscriptionBanner"

export interface PropertySummary {
  id: string
  name: string
  code: string
  logo_url: string
}

interface DashboardShellProps {
  children: React.ReactNode
  properties: PropertySummary[]
  activePropertyId: string
  saasRole: SaaSRole
  userName: string
  userIdentifier: string
  subscription: {
    daysRemaining: number
    isExpired: boolean
    plan: string
  }
}

export default function DashboardShell({
  children,
  properties,
  activePropertyId,
  saasRole,
  userName,
  userIdentifier,
  subscription,
}: DashboardShellProps) {
  const pathname = usePathname()
  const router = useRouter()
  const { isSidebarCollapsed, toggleSidebar, isMobileMenuOpen, setMobileMenuOpen, toggleMobileMenu } =
    useUIStore()
  const { user, originalRole, toggleViewMode } = useAuthStore()

  const [switcherOpen, setSwitcherOpen] = useState(false)
  const [switching, setSwitching] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setSwitcherOpen(false)
      }
    }
    document.addEventListener("mousedown", onClickOutside)
    return () => document.removeEventListener("mousedown", onClickOutside)
  }, [])

  const activeProperty = properties.find((p) => p.id === activePropertyId) || properties[0]
  const canSwitchProperty = ["OWNER", "GM", "SUPER_ADMIN"].includes(saasRole)

  const effectiveUiRole = user?.role || (saasRole === "MEMBER" ? "member" : "admin")

  const adminNav = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { name: "Anggota", href: "/anggota", icon: Users },
    { name: "Simpanan", href: "/simpanan", icon: Wallet },
    { name: "Pinjaman", href: "/pinjaman", icon: CreditCard },
    { name: "Laporan", href: "/laporan", icon: FileText },
    { name: "Pengaturan", href: "/pengaturan", icon: Settings },
  ]

  const saasNav = [
    ...(canSwitchProperty ? [{ name: "Kelola Properti", href: "/properties", icon: Building2 }] : []),
    ...(["OWNER", "GM", "ADMIN", "SUPER_ADMIN"].includes(saasRole)
      ? [
          { name: "Langganan & Billing", href: "/subscription", icon: Crown },
          { name: "Audit Log", href: "/audit-log", icon: History },
        ]
      : []),
    ...(saasRole === "SUPER_ADMIN"
      ? [{ name: "Super Admin SaaS", href: "/super-admin", icon: ShieldCheck }]
      : []),
  ]

  const memberNav = [
    { name: "Dashboard Saya", href: "/dashboard", icon: LayoutDashboard },
    { name: "Histori Simpanan", href: "/simpanan", icon: Wallet },
    { name: "Pinjaman Saya", href: "/pinjaman", icon: CreditCard },
  ]

  const navigation = effectiveUiRole === "admin" ? adminNav : memberNav

  const handleSwitchProperty = async (propId: string) => {
    if (propId === activePropertyId) {
      setSwitcherOpen(false)
      return
    }
    setSwitching(true)
    try {
      await setTenantCookie(propId)
      setSwitcherOpen(false)
      router.refresh()
    } finally {
      setSwitching(false)
    }
  }

  return (
    <div className="flex h-screen overflow-hidden">
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-40 md:hidden animate-in fade-in"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      <aside
        className={cn(
          "bg-white/90 backdrop-blur-md border-r border-slate-200/80 transition-all duration-300 ease-in-out flex flex-col shrink-0 z-50",
          "fixed inset-y-0 left-0 md:relative md:translate-x-0",
          isMobileMenuOpen ? "translate-x-0 w-64 shadow-2xl" : "-translate-x-full w-64 md:w-auto",
          "md:flex",
          isSidebarCollapsed && !isMobileMenuOpen ? "md:w-16" : "md:w-64"
        )}
      >
        <button
          onClick={toggleSidebar}
          className="hidden md:flex absolute -right-3 top-6 bg-white border border-slate-200 rounded-full p-1 shadow-sm hover:shadow-md hover:bg-slate-50 transition-all text-slate-500 z-10"
        >
          {isSidebarCollapsed && !isMobileMenuOpen ? (
            <ChevronRight size={14} />
          ) : (
            <ChevronLeft size={14} />
          )}
        </button>

        {/* Property Switcher Header */}
        <div className="p-3 border-b border-slate-100 relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => canSwitchProperty && setSwitcherOpen(!switcherOpen)}
            disabled={!canSwitchProperty || switching}
            className={cn(
              "w-full flex items-center gap-2.5 p-1.5 rounded-xl transition-colors text-left",
              canSwitchProperty ? "hover:bg-slate-50 cursor-pointer" : "cursor-default"
            )}
          >
            <div className="h-9 w-9 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0 overflow-hidden">
              <img
                src={activeProperty?.logo_url || "/Logo.png"}
                alt="Logo"
                className="w-full h-full object-contain p-0.5"
              />
            </div>
            {(!isSidebarCollapsed || isMobileMenuOpen) && (
              <>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-xs text-slate-900 truncate">
                    {activeProperty?.name || "KoperasiHub"}
                  </div>
                  <div className="text-[10px] font-semibold text-emerald-600 uppercase tracking-wider truncate">
                    {saasRole === "SUPER_ADMIN"
                      ? "Super Admin"
                      : effectiveUiRole === "admin"
                      ? `Pengelola (${saasRole})`
                      : "Anggota"}
                  </div>
                </div>
                {canSwitchProperty && (
                  <ChevronDown
                    size={14}
                    className={cn(
                      "text-slate-400 transition-transform shrink-0",
                      switcherOpen && "rotate-180"
                    )}
                  />
                )}
              </>
            )}
          </button>

          {switcherOpen && (!isSidebarCollapsed || isMobileMenuOpen) && (
            <div className="absolute left-3 right-3 top-16 bg-white border border-slate-200 rounded-xl shadow-xl z-50 py-1.5 animate-in fade-in zoom-in-95 duration-150">
              <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Pilih Properti ({properties.length})
              </div>
              <div className="max-h-52 overflow-y-auto">
                {properties.map((prop) => (
                  <button
                    key={prop.id}
                    type="button"
                    onClick={() => handleSwitchProperty(prop.id)}
                    className="w-full px-3 py-2 flex items-center justify-between text-xs hover:bg-slate-50 text-left"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="font-semibold text-slate-800 truncate">{prop.name}</div>
                      {prop.code && <div className="text-[10px] text-slate-400">{prop.code}</div>}
                    </div>
                    {prop.id === activeProperty?.id && (
                      <Check size={14} className="text-emerald-600 shrink-0" />
                    )}
                  </button>
                ))}
              </div>
              <div className="border-t border-slate-100 mt-1 pt-1 px-2">
                <Link
                  href="/properties"
                  onClick={() => setSwitcherOpen(false)}
                  className="flex items-center gap-1.5 px-2 py-1.5 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50 rounded-lg"
                >
                  <Plus size={13} /> Tambah / Kelola Properti
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto">
          <div className="space-y-1">
            {(!isSidebarCollapsed || isMobileMenuOpen) && (
              <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Operasional Koperasi
              </p>
            )}
            {navigation.map((item) => {
              const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname?.startsWith(item.href))
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all group",
                    isActive
                      ? "bg-slate-900 text-white shadow-sm"
                      : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                  )}
                >
                  <item.icon
                    size={18}
                    className={cn(
                      "transition-colors shrink-0",
                      isActive ? "text-white" : "text-slate-400 group-hover:text-slate-600"
                    )}
                  />
                  {(!isSidebarCollapsed || isMobileMenuOpen) && (
                    <span className="truncate">{item.name}</span>
                  )}
                </Link>
              )
            })}
          </div>

          {effectiveUiRole === "admin" && saasNav.length > 0 && (
            <div className="space-y-1 pt-2 border-t border-slate-100">
              {(!isSidebarCollapsed || isMobileMenuOpen) && (
                <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Multi-Property & SaaS
                </p>
              )}
              {saasNav.map((item) => {
                const isActive = pathname === item.href || pathname?.startsWith(item.href)
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all group",
                      isActive
                        ? "bg-emerald-600 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                    )}
                  >
                    <item.icon
                      size={18}
                      className={cn(
                        "transition-colors shrink-0",
                        isActive ? "text-white" : "text-slate-400 group-hover:text-slate-600"
                      )}
                    />
                    {(!isSidebarCollapsed || isMobileMenuOpen) && (
                      <span className="truncate">{item.name}</span>
                    )}
                  </Link>
                )
              })}
            </div>
          )}
        </nav>

        {/* User Footer */}
        <div className="p-3 border-t border-slate-100">
          <div
            className={cn(
              "flex items-center gap-2 rounded-lg p-1.5",
              isSidebarCollapsed && !isMobileMenuOpen ? "justify-center" : "justify-between"
            )}
          >
            <div className="flex items-center gap-2 overflow-hidden">
              <div className="h-8 w-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xs shrink-0">
                {userName.charAt(0).toUpperCase()}
              </div>
              {(!isSidebarCollapsed || isMobileMenuOpen) && (
                <div className="flex flex-col overflow-hidden">
                  <span className="text-xs font-bold text-slate-900 leading-tight truncate">
                    {userName}
                  </span>
                  <span className="text-[10px] text-slate-500 truncate">{userIdentifier}</span>
                </div>
              )}
            </div>
            {(!isSidebarCollapsed || isMobileMenuOpen) && (
              <div className="flex items-center gap-1">
                {originalRole === "admin" && (
                  <button
                    type="button"
                    onClick={toggleViewMode}
                    className={cn(
                      "p-1.5 rounded transition-colors",
                      effectiveUiRole === "admin"
                        ? "text-emerald-600 hover:bg-emerald-50"
                        : "text-amber-600 hover:bg-amber-50"
                    )}
                    title={
                      effectiveUiRole === "admin"
                        ? "Preview Tampilan Anggota"
                        : "Kembali ke Tampilan Pengelola"
                    }
                  >
                    {effectiveUiRole === "admin" ? <Eye size={16} /> : <EyeOff size={16} />}
                  </button>
                )}
                <form action="/api/auth/signout" method="POST">
                  <button
                    type="submit"
                    className="text-slate-400 hover:text-rose-600 transition-colors p-1.5 rounded hover:bg-rose-50"
                    title="Keluar"
                  >
                    <LogOut size={16} />
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 relative">
        <header className="md:hidden h-12 flex items-center justify-between mb-3">
          <button
            onClick={toggleMobileMenu}
            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md"
          >
            <Menu size={20} />
          </button>
          <span className="text-xs font-bold text-slate-800 truncate max-w-[200px]">
            {activeProperty?.name}
          </span>
          <div className="w-7" />
        </header>

        <SubscriptionBanner
          daysRemaining={subscription.daysRemaining}
          isExpired={subscription.isExpired}
          plan={subscription.plan}
        />

        <div className="pb-8">{children}</div>
      </main>
    </div>
  )
}
