import crypto, { createHash } from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { writeAuditLog } from '@/lib/audit'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const {
      order_id,
      status_code,
      gross_amount,
      signature_key,
      transaction_status,
      fraud_status,
      transaction_id,
    } = body

    const serverKey = process.env.MIDTRANS_SERVER_KEY
    if (!serverKey) {
      return NextResponse.json({ error: 'Server misconfigured' }, { status: 500 })
    }

    const expectedSignature = createHash('sha512')
      .update(`${order_id}${status_code}${gross_amount}${serverKey}`)
      .digest('hex')

    const expectedBuf = Buffer.from(expectedSignature, 'utf8')
    const providedBuf = Buffer.from(String(signature_key || ''), 'utf8')
    if (
      expectedBuf.length !== providedBuf.length ||
      !crypto.timingSafeEqual(expectedBuf, providedBuf)
    ) {
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
    }

    if (typeof order_id !== 'string') {
      return NextResponse.json({ status: 'ignored' }, { status: 400 })
    }

    const invoiceNumberMatch = order_id.match(/^KOP-(INV-[A-Z0-9-]+)-ATT-\d+$/)
    if (!invoiceNumberMatch) {
      return NextResponse.json({ status: 'ignored', message: 'Unknown order format' }, { status: 200 })
    }
    const invoiceNumber = invoiceNumberMatch[1]

    const isSuccess =
      (transaction_status === 'settlement' || transaction_status === 'capture') &&
      (fraud_status === 'accept' || fraud_status === undefined)
    const isFailed =
      transaction_status === 'deny' ||
      transaction_status === 'cancel' ||
      transaction_status === 'expire'
    const isReversal = transaction_status === 'refund' || transaction_status === 'chargeback'

    if (!isSuccess && !isFailed && !isReversal) {
      return NextResponse.json({ received: true, action: 'none' })
    }

    const invoice = await prisma.invoice.findUnique({
      where: { invoice_number: invoiceNumber },
      include: { tenant: true },
    })

    if (!invoice) {
      return NextResponse.json({ status: 'ignored', message: 'Invoice not found' }, { status: 200 })
    }

    const txIdStr = typeof transaction_id === 'string' ? transaction_id.trim() : null

    if (isFailed) {
      await prisma.invoice.updateMany({
        where: { invoice_number: invoiceNumber, status: 'PENDING' },
        data: {
          status: 'FAILED',
          ...(txIdStr ? { transaction_id: txIdStr } : {}),
        },
      })
      return NextResponse.json({ received: true, action: 'marked_failed' })
    }

    if (isReversal) {
      await prisma.$transaction(async (tx) => {
        await tx.invoice.update({
          where: { id: invoice.id },
          data: {
            status: transaction_status === 'refund' ? 'REFUNDED' : 'CHARGED_BACK',
            ...(txIdStr ? { transaction_id: txIdStr } : {}),
          },
        })
        await tx.tenant.update({
          where: { id: invoice.tenant_id },
          data: { status: 'PAST_DUE' },
        })
        await writeAuditLog(tx, {
          tenantId: invoice.tenant_id,
          actorId: 'MIDTRANS_WEBHOOK',
          action: 'SUBSCRIPTION_REVERSAL',
          entity: 'Invoice',
          entityId: invoiceNumber,
          afterState: { transaction_status },
        })
      })
      return NextResponse.json({ received: true, action: 'marked_reversed' })
    }

    // Success settlement (idempotent row lock)
    await prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<Array<{ id: string; status: string }>>`
        SELECT id, status::text FROM "Invoice" WHERE invoice_number = ${invoiceNumber} FOR UPDATE
      `
      if (!locked[0] || locked[0].status === 'PAID') return

      await tx.invoice.update({
        where: { invoice_number: invoiceNumber },
        data: {
          status: 'PAID',
          ...(txIdStr ? { transaction_id: txIdStr } : {}),
        },
      })

      const items = Array.isArray(invoice.items) ? (invoice.items as Array<Record<string, unknown>>) : []
      const planItem = items.find((i) => typeof i.id === 'string' && i.id.startsWith('plan-'))
      const addonItem = items.find((i) => i.id === 'addon-member-quota' || i.id === 'extra-member-quota')

      if (invoiceNumber.startsWith('INV-ADDON') && addonItem) {
        const addCount = Number(addonItem.extra_members || addonItem.quantity || 0)
        await tx.tenant.update({
          where: { id: invoice.tenant_id },
          data: { extra_member_quota: { increment: addCount } },
        })
      } else {
        const isAnnual = typeof planItem?.name === 'string' && planItem.name.includes('1 Tahun')
        const daysToAdd = isAnnual ? 365 : 30
        const baseDate =
          invoice.tenant.subscription_ends_at && invoice.tenant.subscription_ends_at.getTime() > Date.now()
            ? invoice.tenant.subscription_ends_at
            : new Date()
        const nextEndsAt = new Date(baseDate.getTime() + daysToAdd * 24 * 60 * 60 * 1000)
        const nextPlan =
          typeof planItem?.id === 'string'
            ? planItem.id.replace('plan-', '').toUpperCase()
            : invoice.tenant.subscription_plan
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
        actorId: 'MIDTRANS_WEBHOOK',
        action: 'SUBSCRIPTION_PAYMENT_SETTLED',
        entity: 'Invoice',
        entityId: invoiceNumber,
        afterState: { amount: Number(invoice.amount), transaction_id: txIdStr },
      })
    })

    return NextResponse.json({ received: true, action: 'settled' })
  } catch (err) {
    console.error('[Midtrans Webhook Error]:', err)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
