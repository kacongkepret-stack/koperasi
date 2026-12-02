import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { getUserContext, getUserRole, requiresPasswordSetup } from "@/lib/tenant"
import { getWorkspaceDataAction } from "@/actions/koperasi"
import DashboardShell from "@/components/layout/DashboardShell"
import WorkspaceHydrator from "@/components/layout/WorkspaceHydrator"

export const dynamic = "force-dynamic"
export const preferredRegion = "sin1"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const cookieStore = await cookies()
  const [saasRole, ctx] = await Promise.all([getUserRole(), getUserContext()])
  const { user, tenantId, member } = ctx

  if (!user) {
    redirect("/login")
  }

  if (requiresPasswordSetup(user, member)) {
    redirect("/setup-password")
  }

  if (!tenantId && saasRole !== "SUPER_ADMIN") {
    redirect("/onboarding")
  }

  const properties =
    saasRole === "SUPER_ADMIN"
      ? await prisma.property.findMany({
          where: { deletedAt: null },
          orderBy: { createdAt: "asc" },
        })
      : !["OWNER", "GM"].includes(saasRole) && member
      ? await prisma.property.findMany({
          where: { id: member.property_id, deletedAt: null },
          orderBy: { createdAt: "asc" },
        })
      : await prisma.property.findMany({
          where: { tenant_id: tenantId!, deletedAt: null },
          orderBy: { createdAt: "asc" },
        })

  if (properties.length === 0) {
    if (saasRole === "SUPER_ADMIN") {
      // Allow Super Admin to reach /super-admin even if no properties exist yet
      return (
        <DashboardShell
          properties={[]}
          activePropertyId=""
          saasRole={saasRole}
          userName={user.email?.split("@")[0] || "Super Admin"}
          userIdentifier={user.email || "SUPER_ADMIN"}
          subscription={{ daysRemaining: 999, isExpired: false, plan: "ENTERPRISE" }}
        >
          {children}
        </DashboardShell>
      )
    }
    redirect("/onboarding")
  }

  let activePropertyId = cookieStore.get("active_property_id")?.value || ""
  if (!activePropertyId || !properties.some((p) => p.id === activePropertyId)) {
    activePropertyId = properties[0].id
  }

  const activeProperty = properties.find((p) => p.id === activePropertyId) || properties[0]
  const effectiveTenantId = activeProperty.tenant_id

  const [tenant, workspaceData] = await Promise.all([
    prisma.tenant.findUnique({ where: { id: effectiveTenantId } }),
    getWorkspaceDataAction({ role: saasRole, ctx, property: activeProperty }),
  ])
  let daysRemaining = 999
  let isExpired = false
  let plan = tenant?.subscription_plan || "PRO"

  if (tenant && saasRole !== "SUPER_ADMIN") {
    const endsAt =
      tenant.subscription_ends_at ||
      new Date(tenant.createdAt.getTime() + 14 * 24 * 60 * 60 * 1000)
    daysRemaining = Math.ceil((endsAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    isExpired = daysRemaining < 0 || tenant.status !== "ACTIVE"
    plan = tenant.subscription_plan
  }

  const userName =
    member?.nama || ctx.dbUser?.name || user.user_metadata?.full_name || user.email?.split("@")[0] || "User"
  const userIdentifier = member?.nik || user.email || "USER"

  return (
    <DashboardShell
      properties={properties.map((p) => ({
        id: p.id,
        name: p.name,
        code: p.code || "",
        logo_url: p.logo_url || "",
      }))}
      activePropertyId={activeProperty.id}
      saasRole={saasRole}
      userName={userName}
      userIdentifier={userIdentifier}
      subscription={{ daysRemaining, isExpired, plan }}
    >
      {workspaceData && <WorkspaceHydrator data={workspaceData} />}
      {children}
    </DashboardShell>
  )
}
