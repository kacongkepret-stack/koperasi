'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { getUserContext, getUserRole } from '@/lib/tenant'
import { writeAuditLog } from '@/lib/audit'

export async function getSuperAdminOverview() {
  const role = await getUserRole()
  if (role !== 'SUPER_ADMIN') {
    return { authorized: false as const }
  }

  const [tenants, invoices] = await Promise.all([
    prisma.tenant.findMany({
      where: { deletedAt: null },
      include: {
        _count: { select: { properties: true, users: true } },
        properties: {
          where: { deletedAt: null },
          select: {
            id: true,
            name: true,
            _count: { select: { members: true, loans: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.invoice.findMany({
      include: { tenant: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
      take: 30,
    }),
  ])

  return {
    authorized: true as const,
    tenants: tenants.map((t) => ({
      id: t.id,
      name: t.name,
      status: t.status,
      plan: t.subscription_plan,
      endsAt: t.subscription_ends_at?.toISOString() || null,
      extraQuota: t.extra_member_quota,
      propertyCount: t._count.properties,
      userCount: t._count.users,
      properties: t.properties.map((p) => ({
        id: p.id,
        name: p.name,
        memberCount: p._count.members,
        loanCount: p._count.loans,
      })),
      createdAt: t.createdAt.toISOString(),
    })),
    invoices: invoices.map((i) => ({
      id: i.id,
      invoice_number: i.invoice_number,
      tenantName: i.tenant.name,
      amount: Number(i.amount),
      status: i.status,
      createdAt: i.createdAt.toISOString(),
    })),
  }
}

export async function updateTenantSubscriptionAdminAction(
  tenantId: string,
  plan: string,
  status: 'ACTIVE' | 'INACTIVE' | 'EXPIRED' | 'PAST_DUE',
  addDays: number
) {
  const role = await getUserRole()
  const { user } = await getUserContext()
  if (role !== 'SUPER_ADMIN' || !user) throw new Error('Forbidden')

  const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } })
  if (!tenant) throw new Error('Tenant tidak ditemukan.')

  const base =
    tenant.subscription_ends_at && tenant.subscription_ends_at.getTime() > Date.now()
      ? tenant.subscription_ends_at
      : new Date()
  const nextEndsAt =
    addDays > 0 ? new Date(base.getTime() + addDays * 24 * 60 * 60 * 1000) : tenant.subscription_ends_at

  await prisma.tenant.update({
    where: { id: tenantId },
    data: {
      subscription_plan: plan.toUpperCase(),
      status,
      ...(nextEndsAt ? { subscription_ends_at: nextEndsAt } : {}),
    },
  })

  await writeAuditLog(prisma, {
    tenantId,
    actorId: user.id,
    action: 'SUPER_ADMIN_UPDATE_TENANT',
    entity: 'Tenant',
    entityId: tenantId,
    afterState: { plan, status, addDays },
  })

  revalidatePath('/', 'layout')
  return { success: true }
}
