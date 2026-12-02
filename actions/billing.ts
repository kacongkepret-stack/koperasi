'use server'

import crypto from 'crypto'
import { cookies } from 'next/headers'
import { prisma } from '@/lib/prisma'
import {
  EXTRA_MEMBER_ANNUAL_RATE,
  EXTRA_MEMBER_DAILY_RATE,
  EXTRA_MEMBER_MONTHLY_RATE,
  PLANS,
  SETUP_FEE_VALUE,
} from '@/lib/plans'
import { getActiveProperty, getUserContext, getUserRole } from '@/lib/tenant'
import { writeAuditLog } from '@/lib/audit'
import { isConfiguredSecret } from '@/lib/security-utils'

function generateInvoiceNumber(prefix = 'INV'): string {
  const date = new Date().toISOString().slice(2, 10).replace(/-/g, '')
  const rand = crypto.randomBytes(6).toString('hex').toUpperCase()
  return `${prefix}-${date}-${rand}`
}

async function resolveCurrentTenant() {
  const [userCtx, role, activeProp] = await Promise.all([
    getUserContext(),
    getUserRole(),
    getActiveProperty(),
  ])
  const { user, dbUser, tenantId, member } = userCtx
  if (!user) throw new Error('Unauthorized')
  if (!['OWNER', 'GM', 'ADMIN', 'SUPER_ADMIN'].includes(role)) {
    throw new Error('Akses Ditolak: Hanya Owner atau Admin yang dapat mengelola langganan.')
  }

  const cookieStore = await cookies()
  const activePropertyId = activeProp?.id || cookieStore.get('active_property_id')?.value
  let tenant = null

  if (activePropertyId) {
    const prop = await prisma.property.findFirst({
      where: { id: activePropertyId, deletedAt: null },
      include: { tenant: true },
    })
    if (prop?.tenant && prop.tenant.deletedAt === null) {
      if (role === 'SUPER_ADMIN' || (tenantId && prop.tenant_id === tenantId)) {
        if (role !== 'ADMIN' || !member || member.property_id === prop.id) {
          tenant = prop.tenant
        }
      }
    }
  }

  if (!tenant && tenantId) {
    tenant = await prisma.tenant.findFirst({ where: { id: tenantId, deletedAt: null } })
  }

  if (!tenant) throw new Error('Profil Tenant belum dikonfigurasi.')
  return { user, dbUser, tenant }
}

export async function generateInvoiceAndSnapToken(
  plan: string,
  cycle: 'monthly' | 'annual' = 'monthly',
  extraMembers = 0
): Promise<{ snap_token: string; invoice_number: string; amount: number; error?: string }> {
  try {
    const { user, dbUser, tenant } = await resolveCurrentTenant()
    const planKey = plan.toLowerCase()
    const planData = PLANS[planKey]
    if (!planData) throw new Error('Paket tidak valid.')
    if (!planData.allowCheckout) {
      throw new Error('Paket Enterprise memerlukan negosiasi kontrak khusus.')
    }

    const safeExtra = Math.max(0, Math.floor(Number(extraMembers) || 0))
    const memberRate = cycle === 'annual' ? EXTRA_MEMBER_ANNUAL_RATE : EXTRA_MEMBER_MONTHLY_RATE
    const extraCost = safeExtra * memberRate
    const basePrice = cycle === 'annual' ? planData.annualPrice : planData.price
    const hasCustom =
      tenant.custom_price !== null &&
      Number(tenant.custom_price) > 0 &&
      planKey === (tenant.subscription_plan || '').toLowerCase()
    const effectivePrice = hasCustom
      ? cycle === 'annual'
        ? Math.round(Number(tenant.custom_price) * 10)
        : Math.round(Number(tenant.custom_price))
      : basePrice
    const finalAmount = effectivePrice + extraCost

    const previousPaid = await prisma.invoice.findFirst({
      where: {
        tenant_id: tenant.id,
        status: 'PAID',
        invoice_number: { not: { startsWith: 'INV-ADDON' } },
      },
    })

    const invoiceItems = [
      {
        id: `plan-${planKey}`,
        name: `KoperasiHub ${planData.label} (${cycle === 'annual' ? '1 Tahun' : '1 Bulan'})`,
        price: effectivePrice,
        quantity: 1,
        total: effectivePrice,
      },
      ...(safeExtra > 0
        ? [
            {
              id: 'extra-member-quota',
              name: `Ekstra Kuota Anggota (+${safeExtra} Anggota)`,
              price: memberRate,
              quantity: safeExtra,
              total: extraCost,
            },
          ]
        : []),
      ...(!previousPaid
        ? [
            {
              id: 'setup-onboarding-promo',
              name: 'Setup & Migrasi Awal Database Koperasi (Gratis Promo)',
              price: 0,
              original_price: SETUP_FEE_VALUE,
              quantity: 1,
              total: 0,
              is_promo: true,
            },
          ]
        : []),
    ]

    const invoice = await prisma.invoice.create({
      data: {
        invoice_number: generateInvoiceNumber('INV'),
        tenant_id: tenant.id,
        amount: finalAmount,
        status: 'PENDING',
        items: invoiceItems as object,
      },
    })

    const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim()
    const clientKey = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY?.trim()
    if (!isConfiguredSecret(serverKey) || !isConfiguredSecret(clientKey) || !serverKey || !clientKey) {
      return {
        snap_token: 'MOCK_MIDTRANS_TOKEN',
        invoice_number: invoice.invoice_number,
        amount: finalAmount,
        error: 'Midtrans belum diaktifkan — Invoice dibuat dalam status PENDING (dapat dikonfirmasi lewat Super Admin).',
      }
    }

    const midtransClient = await import('midtrans-client')
    const snap = new midtransClient.Snap({
      isProduction: process.env.MIDTRANS_IS_PRODUCTION === 'true',
      serverKey,
      clientKey,
    })

    const timestamp = String(Date.now()).slice(-11)
    const orderId = `KOP-${invoice.invoice_number}-ATT-${timestamp}`.slice(0, 50)

    const parameter = {
      transaction_details: { order_id: orderId, gross_amount: finalAmount },
      item_details: invoiceItems
        .filter((i) => i.total > 0)
        .map((i) => ({ id: i.id, price: i.price, quantity: i.quantity, name: i.name.slice(0, 50) })),
      customer_details: {
        first_name: dbUser?.name || tenant.name,
        email: dbUser?.email || user.email || 'owner@koperasihub.id',
      },
    }

    const transaction = await snap.createTransaction(parameter)
    await prisma.invoice.update({
      where: { id: invoice.id },
      data: { midtrans_url: transaction.redirect_url },
    })

    return {
      snap_token: transaction.token,
      invoice_number: invoice.invoice_number,
      amount: finalAmount,
    }
  } catch (err: unknown) {
    return {
      snap_token: '',
      invoice_number: '',
      amount: 0,
      error: err instanceof Error ? err.message : 'Gagal memproses checkout.',
    }
  }
}

export async function generateExtraMemberInvoice(
  additionalMembers: number
): Promise<{ snap_token: string; invoice_number: string; amount: number; error?: string }> {
  try {
    const { user, dbUser, tenant } = await resolveCurrentTenant()
    const count = Math.max(1, Math.floor(Number(additionalMembers) || 0))
    const endsAt = tenant.subscription_ends_at
      ? new Date(tenant.subscription_ends_at)
      : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
    const remainingDays = Math.max(1, Math.ceil((endsAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    const finalAmount = Math.max(10000, count * remainingDays * EXTRA_MEMBER_DAILY_RATE)

    const items = [
      {
        id: 'addon-member-quota',
        name: `Add-on +${count} Kuota Anggota (${remainingDays} hari prorata)`,
        price: finalAmount,
        quantity: 1,
        total: finalAmount,
        extra_members: count,
      },
    ]

    const invoice = await prisma.invoice.create({
      data: {
        invoice_number: generateInvoiceNumber('INV-ADDON'),
        tenant_id: tenant.id,
        amount: finalAmount,
        status: 'PENDING',
        items: items as object,
      },
    })

    const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim()
    const clientKey = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY?.trim()
    if (!isConfiguredSecret(serverKey) || !isConfiguredSecret(clientKey) || !serverKey || !clientKey) {
      return {
        snap_token: 'MOCK_MIDTRANS_TOKEN',
        invoice_number: invoice.invoice_number,
        amount: finalAmount,
        error: 'Midtrans belum diaktifkan — Invoice Add-on dibuat dalam status PENDING.',
      }
    }

    const midtransClient = await import('midtrans-client')
    const snap = new midtransClient.Snap({
      isProduction: process.env.MIDTRANS_IS_PRODUCTION === 'true',
      serverKey,
      clientKey,
    })

    const timestamp = String(Date.now()).slice(-11)
    const orderId = `KOP-${invoice.invoice_number}-ATT-${timestamp}`.slice(0, 50)

    const transaction = await snap.createTransaction({
      transaction_details: { order_id: orderId, gross_amount: finalAmount },
      item_details: [{ id: 'addon-member-quota', price: finalAmount, quantity: 1, name: items[0].name.slice(0, 50) }],
      customer_details: {
        first_name: dbUser?.name || tenant.name,
        email: dbUser?.email || user.email || 'owner@koperasihub.id',
      },
    })

    await prisma.invoice.update({
      where: { id: invoice.id },
      data: { midtrans_url: transaction.redirect_url },
    })

    return { snap_token: transaction.token, invoice_number: invoice.invoice_number, amount: finalAmount }
  } catch (err: unknown) {
    return {
      snap_token: '',
      invoice_number: '',
      amount: 0,
      error: err instanceof Error ? err.message : 'Gagal membuat invoice add-on.',
    }
  }
}

export async function getTenantSubscriptionInfo() {
  try {
    const { tenant } = await resolveCurrentTenant()
    const [activeMembersCount, propertiesCount, invoices] = await Promise.all([
      prisma.member.count({
        where: {
          property: { tenant_id: tenant.id, deletedAt: null },
          status: 'Aktif',
          deletedAt: null,
        },
      }),
      prisma.property.count({
        where: { tenant_id: tenant.id, deletedAt: null },
      }),
      prisma.invoice.findMany({
        where: { tenant_id: tenant.id },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
    ])

    const planKey = (tenant.subscription_plan || 'pro').toLowerCase()
    const plan = PLANS[planKey] || PLANS.pro
    const endsAt = tenant.subscription_ends_at || new Date(tenant.createdAt.getTime() + 14 * 24 * 60 * 60 * 1000)
    const daysRemaining = Math.ceil((endsAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24))

    return {
      success: true,
      data: {
        tenantId: tenant.id,
        tenantName: tenant.name,
        status: tenant.status,
        planKey,
        planLabel: plan.label,
        endsAt: endsAt.toISOString(),
        daysRemaining,
        isExpired: daysRemaining < 0 || tenant.status !== 'ACTIVE',
        baseMembers: plan.baseMembers,
        extraMembers: tenant.extra_member_quota,
        maxMembers: plan.baseMembers + tenant.extra_member_quota,
        activeMembersCount,
        maxProperties: plan.maxProperties,
        propertiesCount,
        invoices: invoices.map((inv) => ({
          id: inv.id,
          invoice_number: inv.invoice_number,
          amount: Number(inv.amount),
          status: inv.status,
          midtrans_url: inv.midtrans_url,
          createdAt: inv.createdAt.toISOString(),
          items: inv.items,
        })),
      },
    }
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Gagal memuat info langganan.',
    }
  }
}

export async function markInvoicePaidManualBySuperAdmin(invoiceNumber: string) {
  const role = await getUserRole()
  const { user } = await getUserContext()
  if (role !== 'SUPER_ADMIN' || !user) throw new Error('Forbidden')

  const invoice = await prisma.invoice.findUnique({
    where: { invoice_number: invoiceNumber },
    include: { tenant: true },
  })
  if (!invoice || invoice.status === 'PAID') return { success: false, error: 'Invoice tidak valid.' }

  const items = Array.isArray(invoice.items) ? (invoice.items as Array<Record<string, unknown>>) : []
  const planItem = items.find((i) => typeof i.id === 'string' && i.id.startsWith('plan-'))
  const addonItem = items.find((i) => i.id === 'addon-member-quota' || i.id === 'extra-member-quota')

  const isAnnual = typeof planItem?.name === 'string' && planItem.name.includes('1 Tahun')
  const daysToAdd = isAnnual ? 365 : 30
  const baseDate =
    invoice.tenant.subscription_ends_at && invoice.tenant.subscription_ends_at.getTime() > Date.now()
      ? invoice.tenant.subscription_ends_at
      : new Date()
  const nextEndsAt = new Date(baseDate.getTime() + daysToAdd * 24 * 60 * 60 * 1000)

  await prisma.$transaction(async (tx) => {
    await tx.invoice.update({
      where: { id: invoice.id },
      data: { status: 'PAID' },
    })

    if (invoice.invoice_number.startsWith('INV-ADDON') && addonItem) {
      const addCount = Number(addonItem.extra_members || addonItem.quantity || 0)
      await tx.tenant.update({
        where: { id: invoice.tenant_id },
        data: { extra_member_quota: { increment: addCount } },
      })
    } else {
      const nextPlan = typeof planItem?.id === 'string' ? planItem.id.replace('plan-', '').toUpperCase() : invoice.tenant.subscription_plan
      const extraQuota = Number(addonItem?.quantity || 0)
      await tx.tenant.update({
        where: { id: invoice.tenant_id },
        data: {
          status: 'ACTIVE',
          subscription_plan: nextPlan,
          subscription_ends_at: nextEndsAt,
          ...(extraQuota > 0 ? { extra_member_quota: { increment: extraQuota } } : {}),
        },
      })
    }

    await writeAuditLog(tx, {
      tenantId: invoice.tenant_id,
      actorId: user.id,
      action: 'MANUAL_MARK_INVOICE_PAID',
      entity: 'Invoice',
      entityId: invoice.invoice_number,
    })
  })

  return { success: true }
}
