import Link from "next/link"
import { redirect } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { getUserContext } from "@/lib/tenant"
import { prisma } from "@/lib/prisma"
import OnboardingForm from "./OnboardingForm"

export const dynamic = "force-dynamic"

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const params = await searchParams
  const { user, tenantId } = await getUserContext()

  if (!user) redirect("/login")

  let initialPropertyName = ""
  if (tenantId) {
    const [tenant, existingProp] = await Promise.all([
      prisma.tenant.findUnique({ where: { id: tenantId }, select: { name: true } }),
      prisma.property.findFirst({ where: { tenant_id: tenantId, deletedAt: null }, select: { id: true } }),
    ])
    if (existingProp) {
      redirect("/dashboard")
    }
    initialPropertyName = tenant?.name ? `Koperasi ${tenant.name}` : ""
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6 bg-slate-50">
      <div className="max-w-2xl w-full bg-white border border-slate-200 rounded-3xl shadow-xl p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img src="/Logo.png" alt="Logo" className="h-10 w-10 object-contain" />
            <span className="font-black text-slate-900">Setup Properti Pertama</span>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-50 border border-slate-200"
          >
            <ArrowLeft size={13} /> Beranda
          </Link>
        </div>

        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Selamat Datang di KoperasiHub!
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Lengkapi profil properti/unit koperasi pertama Anda. Anda dapat menambah cabang properti lain nanti di menu Kelola Properti.
          </p>
        </div>

        <OnboardingForm initialPropertyName={initialPropertyName} error={params?.error} />
      </div>
    </div>
  )
}
