'use server'

import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import {
  getActiveProperty,
  getUserContext,
  getUserRole,
  verifyPropertyLimit,
  verifyTenantSubscription,
} from '@/lib/tenant'
import { decodeAndValidateBase64Upload } from '@/lib/security-utils'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { writeAuditLog } from '@/lib/audit'

async function uploadPropertyLogoIfBase64(propertyId: string, rawLogo?: string | null): Promise<string | null> {
  if (!rawLogo || !rawLogo.trim()) return null
  if (rawLogo.startsWith('http://') || rawLogo.startsWith('https://')) return rawLogo.trim()

  const validated = decodeAndValidateBase64Upload(rawLogo, ['png', 'jpg', 'webp'])
  if (!validated.ok) {
    throw new Error(validated.error)
  }

  // Try Supabase Storage if service role key is configured; otherwise keep safe validated data URL
  if (process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.NEXT_PUBLIC_SUPABASE_URL) {
    try {
      const BUCKET = 'assets'
      const { data: buckets } = await supabaseAdmin.storage.listBuckets()
      if (!buckets?.find((b) => b.name === BUCKET)) {
        await supabaseAdmin.storage.createBucket(BUCKET, { public: true })
      }
      const filename = `koperasi_logo_${propertyId}_${Date.now()}.${validated.ext}`
      const { error: uploadErr } = await supabaseAdmin.storage
        .from(BUCKET)
        .upload(`logos/${filename}`, validated.buffer, {
          contentType: validated.contentType,
          upsert: true,
        })
      if (!uploadErr) {
        const { data: pub } = supabaseAdmin.storage.from(BUCKET).getPublicUrl(`logos/${filename}`)
        return pub.publicUrl
      }
    } catch {
      // Fall back to validated base64 URL if storage bucket isn't ready
    }
  }

  return rawLogo.trim()
}

export async function createPropertyAction(data: {
  name: string
  code?: string
  address?: string
  phone?: string
  timezone?: string
  simpanan_wajib_bulanan?: number
  bunga_pinjaman?: number
  logo_base64?: string
}) {
  try {
    const [role, ctx] = await Promise.all([getUserRole(), getUserContext()])
    const { user, tenantId } = ctx
    if (!user || !tenantId) throw new Error('Unauthorized')
    if (!['OWNER', 'GM', 'SUPER_ADMIN'].includes(role)) {
      throw new Error('Hanya Owner atau GM yang dapat menambah properti cabang baru.')
    }

    await verifyTenantSubscription()
    if (role !== 'SUPER_ADMIN') {
      await verifyPropertyLimit(tenantId, 1)
    }

    const name = data.name.trim()
    if (!name) throw new Error('Nama properti/koperasi wajib diisi.')

    const created = await prisma.property.create({
      data: {
        tenant_id: tenantId,
        name,
        code: data.code?.trim() || null,
        address: data.address?.trim() || null,
        phone: data.phone?.trim() || null,
        timezone: data.timezone || 'Asia/Jakarta',
        simpanan_wajib_bulanan: Number(data.simpanan_wajib_bulanan ?? 100000),
        bunga_pinjaman: Number(data.bunga_pinjaman ?? 1.0),
      },
    })

    if (data.logo_base64) {
      const logoUrl = await uploadPropertyLogoIfBase64(created.id, data.logo_base64)
      if (logoUrl) {
        await prisma.property.update({
          where: { id: created.id },
          data: { logo_url: logoUrl },
        })
      }
    }

    await writeAuditLog(prisma, {
      tenantId,
      propertyId: created.id,
      actorId: user.id,
      action: 'CREATE_PROPERTY',
      entity: 'Property',
      entityId: created.id,
      afterState: { name: created.name },
    })

    const cookieStore = await cookies()
    cookieStore.set('active_property_id', created.id, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 30 * 24 * 60 * 60,
      path: '/',
    })

    revalidatePath('/', 'layout')
    return { success: true, propertyId: created.id }
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : 'Gagal membuat properti.' }
  }
}

export async function updateActivePropertyAction(data: {
  name: string
  code?: string
  address?: string
  phone?: string
  timezone?: string
  logo_base64?: string
  simpanan_wajib_bulanan?: number
  bunga_pinjaman?: number
  saldo_awal_sistem?: number
  modal_perusahaan?: number
  max_loan_amount?: number
  max_tenor_months?: number
}) {
  try {
    const [role, ctx, property] = await Promise.all([
      getUserRole(),
      getUserContext(),
      getActiveProperty(),
    ])
    const { user, tenantId } = ctx
    if (!user || !tenantId) throw new Error('Unauthorized')
    if (!['ADMIN', 'GM', 'OWNER', 'SUPER_ADMIN'].includes(role)) {
      throw new Error('Akses Ditolak: Hanya pengelola yang dapat mengubah pengaturan properti.')
    }
    if (!property) throw new Error('Properti aktif tidak ditemukan.')

    await verifyTenantSubscription()

    const logoUrl = data.logo_base64
      ? await uploadPropertyLogoIfBase64(property.id, data.logo_base64)
      : property.logo_url

    await prisma.property.update({
      where: { id: property.id },
      data: {
        name: data.name.trim(),
        ...(data.code !== undefined ? { code: data.code.trim() || null } : {}),
        ...(data.address !== undefined ? { address: data.address.trim() || null } : {}),
        ...(data.phone !== undefined ? { phone: data.phone.trim() || null } : {}),
        ...(data.timezone !== undefined ? { timezone: data.timezone } : {}),
        logo_url: logoUrl,
        ...(data.simpanan_wajib_bulanan !== undefined
          ? { simpanan_wajib_bulanan: Number(data.simpanan_wajib_bulanan) }
          : {}),
        ...(data.bunga_pinjaman !== undefined
          ? { bunga_pinjaman: Number(data.bunga_pinjaman) }
          : {}),
        ...(data.saldo_awal_sistem !== undefined
          ? { saldo_awal_sistem: Number(data.saldo_awal_sistem) }
          : {}),
        ...(data.modal_perusahaan !== undefined
          ? { modal_perusahaan: Number(data.modal_perusahaan) }
          : {}),
        ...(data.max_loan_amount !== undefined
          ? { max_loan_amount: Number(data.max_loan_amount) }
          : {}),
        ...(data.max_tenor_months !== undefined
          ? { max_tenor_months: Math.max(1, Math.floor(Number(data.max_tenor_months))) }
          : {}),
      },
    })

    await writeAuditLog(prisma, {
      tenantId: property.tenant_id,
      propertyId: property.id,
      actorId: user.id,
      action: 'UPDATE_PROPERTY_SETTINGS',
      entity: 'Property',
      entityId: property.id,
      afterState: { name: data.name },
    })

    revalidatePath('/', 'layout')
    return { success: true }
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.' }
  }
}

export async function updatePropertyByIdAction(
  propertyId: string,
  data: { name: string; code?: string; address?: string; phone?: string }
) {
  try {
    const [role, ctx] = await Promise.all([getUserRole(), getUserContext()])
    if (!ctx.user || !ctx.tenantId) throw new Error('Unauthorized')
    if (!['OWNER', 'GM', 'SUPER_ADMIN'].includes(role)) {
      throw new Error('Hanya Owner atau GM yang dapat mengubah properti.')
    }

    await verifyTenantSubscription()

    const prop = await prisma.property.findFirst({
      where:
        role === 'SUPER_ADMIN'
          ? { id: propertyId, deletedAt: null }
          : { id: propertyId, tenant_id: ctx.tenantId, deletedAt: null },
    })
    if (!prop) throw new Error('Properti tidak ditemukan.')

    await prisma.property.update({
      where: { id: prop.id },
      data: {
        name: data.name.trim(),
        code: data.code?.trim() || null,
        address: data.address?.trim() || null,
        phone: data.phone?.trim() || null,
      },
    })

    await writeAuditLog(prisma, {
      tenantId: prop.tenant_id,
      propertyId: prop.id,
      actorId: ctx.user.id,
      action: 'EDIT_PROPERTY_META',
      entity: 'Property',
      entityId: prop.id,
      afterState: data,
    })

    revalidatePath('/', 'layout')
    return { success: true }
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : 'Gagal mengubah properti.' }
  }
}

export async function archivePropertyAction(propertyId: string) {
  try {
    const [role, ctx] = await Promise.all([getUserRole(), getUserContext()])
    if (!ctx.user || !ctx.tenantId) throw new Error('Unauthorized')
    if (!['OWNER', 'SUPER_ADMIN'].includes(role)) {
      throw new Error('Hanya Owner yang dapat menghapus/mengarsipkan cabang properti.')
    }

    await verifyTenantSubscription()

    const prop = await prisma.property.findFirst({
      where:
        role === 'SUPER_ADMIN'
          ? { id: propertyId, deletedAt: null }
          : { id: propertyId, tenant_id: ctx.tenantId, deletedAt: null },
    })
    if (!prop) throw new Error('Properti tidak ditemukan.')

    const totalProps = await prisma.property.count({
      where: { tenant_id: prop.tenant_id, deletedAt: null },
    })
    if (totalProps <= 1) {
      throw new Error('Tidak dapat menghapus satu-satunya properti yang tersisa.')
    }

    await prisma.property.update({
      where: { id: prop.id },
      data: { deletedAt: new Date() },
    })

    const cookieStore = await cookies()
    if (cookieStore.get('active_property_id')?.value === prop.id) {
      const nextProp = await prisma.property.findFirst({
        where: { tenant_id: prop.tenant_id, deletedAt: null },
        orderBy: { createdAt: 'asc' },
      })
      if (nextProp) {
        cookieStore.set('active_property_id', nextProp.id, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          maxAge: 30 * 24 * 60 * 60,
          path: '/',
        })
      }
    }

    await writeAuditLog(prisma, {
      tenantId: prop.tenant_id,
      propertyId: prop.id,
      actorId: ctx.user.id,
      action: 'ARCHIVE_PROPERTY',
      entity: 'Property',
      entityId: prop.id,
      beforeState: { name: prop.name },
    })

    revalidatePath('/', 'layout')
    return { success: true }
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : 'Gagal mengarsipkan properti.' }
  }
}
