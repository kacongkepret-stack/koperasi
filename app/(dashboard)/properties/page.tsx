import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { getUserContext, getUserRole } from "@/lib/tenant"
import { PLANS } from "@/lib/plans"
import PropertiesClient from "./PropertiesClient"

export const dynamic = "force-dynamic"

export default async function PropertiesPage() {
  const [role, ctx] = await Promise.all([getUserRole(), getUserContext()])
  if (!ctx.user || !ctx.tenantId) redirect("/login")
  if (!["OWNER", "GM", "SUPER_ADMIN"].includes(role)) redirect("/dashboard")

  const [tenant, properties] = await Promise.all([
    prisma.tenant.findUnique({ where: { id: ctx.tenantId } }),
    prisma.property.findMany({
      where: role === "SUPER_ADMIN" ? { deletedAt: null } : { tenant_id: ctx.tenantId, deletedAt: null },
      include: { _count: { select: { members: true, loans: true } } },
      orderBy: { createdAt: "asc" },
    }),
  ])

  const cookieStore = await cookies()
  const activePropertyId = cookieStore.get("active_property_id")?.value || properties[0]?.id || ""
  const planKey = (tenant?.subscription_plan || "pro").toLowerCase()
  const plan = PLANS[planKey] || PLANS.pro

  return (
    <PropertiesClient
      properties={properties.map((p) => ({
        id: p.id,
        name: p.name,
        code: p.code || "",
        address: p.address || "",
        phone: p.phone || "",
        logo_url: p.logo_url || "",
        simpananWajibBulanan: Number(p.simpanan_wajib_bulanan),
        bungaPinjaman: Number(p.bunga_pinjaman),
        memberCount: p._count.members,
        loanCount: p._count.loans,
      }))}
      activePropertyId={activePropertyId}
      maxProperties={plan.maxProperties}
      planLabel={plan.label}
    />
  )
}
