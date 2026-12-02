import crypto from 'crypto'
import { cookies } from 'next/headers'
import { cache } from 'react'
import { prisma } from './prisma'
import { createClient } from './supabase/server'
import { PLANS } from './plans'

export const MANAGEMENT_ROLES = ['ADMIN', 'GM', 'OWNER', 'SUPER_ADMIN'] as const
export const MULTI_PROPERTY_ROLES = ['OWNER', 'GM', 'SUPER_ADMIN'] as const

export function requiresPasswordSetup(
  user: { user_metadata?: Record<string, unknown> | null } | null,
  member: { is_first_login?: boolean | null } | null
): boolean {
  if (!user) return false
  return user.user_metadata?.needs_password_reset === true || Boolean(member?.is_first_login)
}

const getSupabaseUser = cache(async () => {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    return user
  } catch {
    return null
  }
})

const resolveUserContext = cache(async () => {
  const user = await getSupabaseUser()
  if (!user) {
    return {
      user: null,
      tenantId: null as string | null,
      dbUser: null,
      member: null,
      hasInactiveMember: false,
    }
  }

  const rawDbUser = await prisma.user.findUnique({
    where: { auth_id: user.id },
  })
  const dbUser = rawDbUser && rawDbUser.deletedAt === null ? rawDbUser : null

  const activeMemberFilter = { deletedAt: null, status: 'Aktif' as const }
  const memberInclude = { property: true } as const

  let member = await prisma.member.findFirst({
    where: { auth_id: user.id, ...activeMemberFilter },
    include: memberInclude,
  })

  if (!member && dbUser) {
    member = await prisma.member.findFirst({
      where: { user_id: dbUser.id, ...activeMemberFilter },
      include: memberInclude,
    })
  }

  if (!member && user.email) {
    member = await prisma.member.findFirst({
      where: {
        email: { equals: user.email, mode: 'insensitive' },
        ...activeMemberFilter,
        ...(dbUser ? { property: { tenant_id: dbUser.tenant_id } } : {}),
      },
      include: memberInclude,
    })
  }

  let hasInactiveMember = false
  if (!member && dbUser) {
    const inactive = await prisma.member.findFirst({
      where: {
        property: { tenant_id: dbUser.tenant_id },
        OR: [
          { auth_id: user.id },
          { user_id: dbUser.id },
          ...(user.email ? [{ email: { equals: user.email, mode: 'insensitive' as const } }] : []),
        ],
      },
      select: { id: true },
    })
    hasInactiveMember = Boolean(inactive)
  }

  const tenantId = dbUser ? dbUser.tenant_id : member ? member.property.tenant_id : null

  return { user, tenantId, dbUser, member, hasInactiveMember }
})

export const getUserContext = resolveUserContext

export async function getUserRole(): Promise<'MEMBER' | 'ADMIN' | 'GM' | 'OWNER' | 'SUPER_ADMIN'> {
  const { user, dbUser, member, hasInactiveMember } = await resolveUserContext()
  if (!user) return 'MEMBER'

  const appMetaRole = user.app_metadata?.koperasi_role || user.app_metadata?.role
  if (appMetaRole === 'SUPER_ADMIN') {
    return 'SUPER_ADMIN'
  }

  if (dbUser && !dbUser.deletedAt && (appMetaRole === 'OWNER' || dbUser.app_role === 'OWNER')) {
    return 'OWNER'
  }

  if (member) {
    return member.app_role
  }

  if (dbUser && !dbUser.deletedAt && !hasInactiveMember) {
    return dbUser.app_role
  }

  if (typeof appMetaRole === 'string' && ['MEMBER', 'ADMIN', 'GM', 'OWNER', 'SUPER_ADMIN'].includes(appMetaRole)) {
    return appMetaRole as 'MEMBER' | 'ADMIN' | 'GM' | 'OWNER' | 'SUPER_ADMIN'
  }

  return 'MEMBER'
}

export async function getActiveProperty() {
  const { user, tenantId, member } = await resolveUserContext()
  if (!user || !tenantId) return null

  const cookieStore = await cookies()
  const activePropertyId = cookieStore.get('active_property_id')?.value
  const role = await getUserRole()

  if (activePropertyId) {
    if (role === 'SUPER_ADMIN') {
      const prop = await prisma.property.findFirst({
        where: { id: activePropertyId, deletedAt: null },
      })
      if (prop) return prop
    } else if (['OWNER', 'GM'].includes(role) || !member) {
      const prop = await prisma.property.findFirst({
        where: { id: activePropertyId, tenant_id: tenantId, deletedAt: null },
      })
      if (prop) return prop
    } else if (member.property_id === activePropertyId && member.property?.deletedAt === null) {
      return member.property
    }
  }

  if (member?.property && member.property.deletedAt === null) {
    return member.property
  }

  return await prisma.property.findFirst({
    where: { tenant_id: tenantId, deletedAt: null },
    orderBy: { createdAt: 'asc' },
  })
}

export async function assertTenantSubscriptionActive(tenantId: string) {
  if (!tenantId) throw new Error('Tenant tidak ditemukan.')

  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { subscription_ends_at: true, status: true, deletedAt: true },
  })

  if (!tenant || tenant.deletedAt !== null) {
    throw new Error('Tenant tidak ditemukan atau sudah dinonaktifkan.')
  }

  if (tenant.status !== 'ACTIVE' || !tenant.subscription_ends_at) {
    throw new Error('READ_ONLY_MODE: Masa berlangganan telah berakhir. Silakan perpanjang paket untuk melakukan perubahan data.')
  }

  if (Date.now() > tenant.subscription_ends_at.getTime()) {
    throw new Error('READ_ONLY_MODE: Masa berlangganan telah berakhir. Silakan perpanjang paket untuk melakukan perubahan data.')
  }
}

export async function verifyTenantSubscription() {
  const { tenantId } = await resolveUserContext()
  const role = await getUserRole()

  if (role === 'SUPER_ADMIN') return
  if (!tenantId) throw new Error('Tenant tidak ditemukan.')

  await assertTenantSubscriptionActive(tenantId)
}

export async function verifyMemberLimit(tenantId: string, incomingCount = 1) {
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { subscription_plan: true, extra_member_quota: true },
  })
  if (!tenant) throw new Error('Tenant tidak ditemukan.')

  const planKey = (tenant.subscription_plan || 'pro').toLowerCase()
  const plan = PLANS[planKey] || PLANS.starter
  const limit = plan.baseMembers + (tenant.extra_member_quota || 0)

  const currentCount = await prisma.member.count({
    where: {
      property: { tenant_id: tenantId, deletedAt: null },
      status: 'Aktif',
      deletedAt: null,
    },
  })

  if (currentCount + incomingCount > limit) {
    throw new Error(
      `Kuota anggota aktif paket ${plan.label} (${limit} anggota) sudah penuh (saat ini: ${currentCount}). Silakan upgrade paket atau tambah kuota anggota ekstra di menu Langganan.`
    )
  }
}

export async function verifyPropertyLimit(tenantId: string, incomingCount = 1) {
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { subscription_plan: true },
  })
  if (!tenant) throw new Error('Tenant tidak ditemukan.')

  const planKey = (tenant.subscription_plan || 'pro').toLowerCase()
  const plan = PLANS[planKey] || PLANS.starter

  const currentCount = await prisma.property.count({
    where: { tenant_id: tenantId, deletedAt: null },
  })

  if (currentCount + incomingCount > plan.maxProperties) {
    throw new Error(
      `Batas jumlah properti untuk paket ${plan.label} maksimal ${plan.maxProperties} properti. Silakan upgrade paket untuk menambah cabang properti baru.`
    )
  }
}

export function generateTemporaryPin(): string {
  const weakPatterns = [
    /^(\d)\1{7}$/,
    /^(01234567|12345678|23456789|98765432|87654321|76543210)$/,
  ]
  for (let i = 0; i < 10; i++) {
    const pin = String(crypto.randomInt(10_000_000, 100_000_000))
    if (!weakPatterns.some((rx) => rx.test(pin))) {
      return pin
    }
  }
  return String(crypto.randomInt(10_000_000, 100_000_000))
}
