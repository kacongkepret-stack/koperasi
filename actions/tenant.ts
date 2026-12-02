'use server'

import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { getUserContext, getUserRole } from '@/lib/tenant'
import { prisma } from '@/lib/prisma'

export async function setTenantCookie(propertyId: string) {
  const { user, tenantId, member } = await getUserContext()
  if (!user || !tenantId) throw new Error('Unauthorized')

  const role = await getUserRole()
  if (role === 'SUPER_ADMIN') {
    const valid = await prisma.property.findFirst({
      where: { id: propertyId, deletedAt: null },
      select: { id: true },
    })
    if (!valid) throw new Error('Properti tidak ditemukan.')
  } else {
    if (!['OWNER', 'GM'].includes(role) && (!member || member.property_id !== propertyId)) {
      throw new Error('Akses properti tidak diizinkan.')
    }
    const valid = await prisma.property.findFirst({
      where: { id: propertyId, tenant_id: tenantId, deletedAt: null },
      select: { id: true },
    })
    if (!valid) throw new Error('Akses properti tidak diizinkan.')
  }

  const cookieStore = await cookies()
  const expires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)

  cookieStore.set('active_property_id', propertyId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    expires,
    path: '/',
  })

  revalidatePath('/', 'layout')
}
