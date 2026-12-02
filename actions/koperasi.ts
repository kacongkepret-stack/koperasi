'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import {
  generateTemporaryPin,
  getActiveProperty,
  getUserContext,
  getUserRole,
  verifyMemberLimit,
  verifyTenantSubscription,
} from '@/lib/tenant'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { writeAuditLog } from '@/lib/audit'

const BULAN_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'Nopember',
  'Desember',
]

function getCurrentMonthKey(): string {
  const now = new Date()
  return `${now.getFullYear()}-${BULAN_NAMES[now.getMonth()]}`
}

async function requirePropertyAccess(allowedRoles: ReadonlyArray<string>) {
  const [role, ctx, property] = await Promise.all([
    getUserRole(),
    getUserContext(),
    getActiveProperty(),
  ])
  if (!ctx.user || !ctx.tenantId) {
    throw new Error('Unauthorized: Silakan login terlebih dahulu.')
  }
  if (!allowedRoles.includes(role)) {
    throw new Error('Forbidden: Anda tidak memiliki izin untuk tindakan ini.')
  }
  if (!property) {
    throw new Error('Properti aktif tidak ditemukan.')
  }
  return { role, ctx, property }
}

// ==========================================
// 1. HYDRATION / READ WORKSPACE
// ==========================================

export async function getWorkspaceDataAction(preloaded?: {
  role: 'MEMBER' | 'ADMIN' | 'GM' | 'OWNER' | 'SUPER_ADMIN'
  ctx: Awaited<ReturnType<typeof getUserContext>>
  property: NonNullable<Awaited<ReturnType<typeof getActiveProperty>>>
}) {
  const [role, ctx, property] = preloaded
    ? [preloaded.role, preloaded.ctx, preloaded.property]
    : await Promise.all([getUserRole(), getUserContext(), getActiveProperty()])

  if (!ctx.user || !ctx.tenantId || !property) {
    return null
  }

  const [members, loans, transactions, expenses] = await Promise.all([
    prisma.member.findMany({
      where: { property_id: property.id, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.loan.findMany({
      where: { property_id: property.id },
      include: { member: { select: { nama: true, nik: true } } },
      orderBy: { created_at: 'desc' },
    }),
    prisma.transaction.findMany({
      where: { property_id: property.id },
      orderBy: { created_at: 'desc' },
    }),
    prisma.expense.findMany({
      where: { property_id: property.id },
      orderBy: { created_at: 'desc' },
    }),
  ])

  return {
    role,
    user: {
      id: ctx.user.id,
      email: ctx.user.email || '',
      nama: ctx.member?.nama || ctx.dbUser?.name || ctx.user.email?.split('@')[0] || 'User',
      nik: ctx.member?.nik || ctx.member?.email || ctx.user.email || 'ADMIN',
      memberId: ctx.member?.id || null,
    },
    property: {
      id: property.id,
      name: property.name,
      code: property.code || '',
      address: property.address || '',
      phone: property.phone || '',
      logo_url: property.logo_url || '',
      simpananWajibBulanan: Number(property.simpanan_wajib_bulanan),
      bungaPinjaman: Number(property.bunga_pinjaman),
      saldoAwalSistem: Number(property.saldo_awal_sistem),
      modalPerusahaan: Number(property.modal_perusahaan),
      maxLoanAmount: Number(property.max_loan_amount),
      maxTenorMonths: property.max_tenor_months,
      departments: Array.isArray(property.departments) ? (property.departments as string[]) : [],
      historicalLaba: (property.historical_laba as Record<string, number>) || {},
      lastPostedSimpananMonth: property.last_posted_simpanan_month || '',
      lastPostedCicilanMonth: property.last_posted_cicilan_month || '',
    },
    members: members.map((m) => ({
      id: m.id,
      nik: m.nik || '',
      email: m.email || '',
      has_portal_access: Boolean(m.auth_id),
      nama: m.nama,
      departemen: m.departemen,
      status: m.status as 'Aktif' | 'Inaktif',
      app_role: m.app_role,
      bergabung_sejak: m.bergabung_sejak.toISOString(),
      saldo_pokok: Number(m.saldo_pokok),
      saldo_wajib: Number(m.saldo_wajib),
      saldo_shu: Number(m.saldo_shu),
    })),
    loans: loans.map((l) => ({
      id: l.id,
      member_id: l.member_id,
      nama: l.member?.nama || 'Unknown',
      nominal: Number(l.nominal),
      status: l.status as 'Pending' | 'Approved' | 'Rejected' | 'Lunas',
      tenor: l.tenor,
      cicilan_ke: l.cicilan_ke,
      bunga_rate: l.bunga_rate !== null ? Number(l.bunga_rate) : null,
      created_at: l.created_at.toISOString(),
    })),
    transactions: transactions.map((t) => ({
      id: t.id,
      member_id: t.member_id,
      tipe: t.tipe,
      nominal: Number(t.nominal),
      keterangan: t.keterangan,
      created_at: t.created_at.toISOString(),
    })),
    expenses: expenses.map((e) => ({
      id: e.id,
      keterangan: e.keterangan,
      nominal: Number(e.nominal),
      tanggal: e.tanggal,
    })),
  }
}

// ==========================================
// 2. MEMBER MANAGEMENT
// ==========================================

export async function createMemberAction(input: {
  nik?: string
  nama: string
  departemen: string
  status: 'Aktif' | 'Inaktif'
  email?: string
  app_role?: 'MEMBER' | 'ADMIN'
}) {
  try {
    const { ctx, property } = await requirePropertyAccess(['ADMIN', 'GM', 'OWNER', 'SUPER_ADMIN'])
    await verifyTenantSubscription()

    if (input.status === 'Aktif') {
      await verifyMemberLimit(property.tenant_id, 1)
    }

    const cleanNik = input.nik?.trim().toLowerCase().replace(/\s+/g, '') || null
    const cleanName = input.nama.trim()
    const cleanEmail = input.email?.trim().toLowerCase() || null
    const assignedRole = input.app_role === 'ADMIN' ? 'ADMIN' : 'MEMBER'

    if (!cleanName) {
      throw new Error('Nama lengkap wajib diisi.')
    }

    if (cleanNik) {
      const duplicate = await prisma.member.findFirst({
        where: { property_id: property.id, nik: cleanNik, deletedAt: null },
        select: { id: true },
      })
      if (duplicate) {
        throw new Error(`NIK "${cleanNik}" sudah digunakan di properti ini.`)
      }
    }

    let createdAuthId: string | null = null
    let tempPin: string | null = null

    if (cleanEmail && process.env.SUPABASE_SERVICE_ROLE_KEY) {
      const existingUser = await prisma.user.findUnique({
        where: { email: cleanEmail },
        select: { id: true },
      })
      if (existingUser) {
        throw new Error(`Email "${cleanEmail}" sudah terdaftar di sistem.`)
      }

      tempPin = generateTemporaryPin()
      const { data: authData, error: authErr } = await supabaseAdmin.auth.admin.createUser({
        email: cleanEmail,
        password: tempPin,
        email_confirm: true,
        user_metadata: {
          full_name: cleanName,
          needs_password_reset: true,
        },
        app_metadata: {
          koperasi_role: assignedRole,
          tenant_id: property.tenant_id,
        },
      })

      if (authErr || !authData.user) {
        throw new Error(authErr?.message || 'Gagal membuat akun login anggota.')
      }
      createdAuthId = authData.user.id
    }

    try {
      const member = await prisma.$transaction(async (tx) => {
        let userId: string | null = null
        if (createdAuthId && cleanEmail) {
          const u = await tx.user.create({
            data: {
              tenant_id: property.tenant_id,
              auth_id: createdAuthId,
              email: cleanEmail,
              name: cleanName,
              app_role: assignedRole,
            },
          })
          userId = u.id
        }

        return await tx.member.create({
          data: {
            property_id: property.id,
            user_id: userId,
            auth_id: createdAuthId,
            nik: cleanNik,
            email: cleanEmail,
            nama: cleanName,
            departemen: input.departemen || 'Umum',
            status: input.status,
            app_role: assignedRole,
            is_first_login: Boolean(createdAuthId),
          },
        })
      })

      await writeAuditLog(prisma, {
        tenantId: property.tenant_id,
        propertyId: property.id,
        actorId: ctx.user!.id,
        action: 'CREATE_MEMBER',
        entity: 'Member',
        entityId: member.id,
        afterState: { nik: cleanNik, nama: cleanName, email: cleanEmail, app_role: assignedRole },
      })

      revalidatePath('/', 'layout')
      return { success: true, memberId: member.id, tempPin }
    } catch (dbErr) {
      if (createdAuthId) {
        await supabaseAdmin.auth.admin.deleteUser(createdAuthId).catch(() => {})
      }
      throw dbErr
    }
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : 'Gagal menambah anggota.' }
  }
}

export async function updateMemberSaldoAction(
  memberId: string,
  pokok: number,
  wajib: number,
  shu: number
) {
  try {
    const { ctx, property } = await requirePropertyAccess(['ADMIN', 'GM', 'OWNER', 'SUPER_ADMIN'])
    await verifyTenantSubscription()

    const member = await prisma.member.findFirst({
      where: { id: memberId, property_id: property.id, deletedAt: null },
    })
    if (!member) throw new Error('Anggota tidak ditemukan di properti ini.')

    await prisma.member.update({
      where: { id: member.id },
      data: {
        saldo_pokok: Number(pokok),
        saldo_wajib: Number(wajib),
        saldo_shu: Number(shu),
      },
    })

    await writeAuditLog(prisma, {
      tenantId: property.tenant_id,
      propertyId: property.id,
      actorId: ctx.user!.id,
      action: 'UPDATE_MEMBER_SALDO',
      entity: 'Member',
      entityId: member.id,
      beforeState: {
        saldo_pokok: Number(member.saldo_pokok),
        saldo_wajib: Number(member.saldo_wajib),
        saldo_shu: Number(member.saldo_shu),
      },
      afterState: { saldo_pokok: pokok, saldo_wajib: wajib, saldo_shu: shu },
    })

    revalidatePath('/', 'layout')
    return { success: true }
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : 'Gagal memperbarui saldo.' }
  }
}

export async function distributeMemberShuAction(
  memberId: string,
  totalHak: number,
  dicairkan: number
) {
  try {
    const { ctx, property } = await requirePropertyAccess(['ADMIN', 'GM', 'OWNER', 'SUPER_ADMIN'])
    await verifyTenantSubscription()

    if (dicairkan > totalHak || totalHak < 0 || dicairkan < 0) {
      throw new Error('Nominal pencairan tidak boleh melebihi total hak SHU.')
    }

    const member = await prisma.member.findFirst({
      where: { id: memberId, property_id: property.id, deletedAt: null },
    })
    if (!member) throw new Error('Anggota tidak ditemukan.')

    const shuDisimpan = totalHak - dicairkan

    await prisma.$transaction(async (tx) => {
      await tx.member.update({
        where: { id: member.id },
        data: {
          saldo_shu: { increment: shuDisimpan },
        },
      })

      if (dicairkan > 0) {
        await tx.transaction.create({
          data: {
            property_id: property.id,
            member_id: member.id,
            tipe: 'PENCAIRAN_SHU',
            nominal: dicairkan,
            keterangan: `Pencairan Tunai SHU ${member.nama}`,
          },
        })
      }
    })

    await writeAuditLog(prisma, {
      tenantId: property.tenant_id,
      propertyId: property.id,
      actorId: ctx.user!.id,
      action: 'DISTRIBUTE_MEMBER_SHU',
      entity: 'Member',
      entityId: member.id,
      afterState: { totalHak, dicairkan, shuDisimpan },
    })

    revalidatePath('/', 'layout')
    return { success: true }
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : 'Gagal membagikan SHU.' }
  }
}

export async function distributeMassShuAction(dicairkanPerOrangTotal: number) {
  try {
    const { ctx, property } = await requirePropertyAccess(['ADMIN', 'GM', 'OWNER', 'SUPER_ADMIN'])
    await verifyTenantSubscription()

    const members = await prisma.member.findMany({
      where: { property_id: property.id, status: 'Aktif', deletedAt: null },
    })
    if (members.length === 0) throw new Error('Tidak ada anggota aktif.')

    const historical = (property.historical_laba as Record<string, number>) || {}
    const currentYear = new Date().getFullYear()
    const totalLabaTahunan = BULAN_NAMES.reduce(
      (acc, bulan) => acc + (Number(historical[`${currentYear}-${bulan}`]) || 0),
      0
    )
    const shuBersih = totalLabaTahunan * 0.95
    if (shuBersih <= 0) throw new Error('Belum ada SHU Bersih yang dapat dibagikan tahun ini.')

    const totalDicairkan = Math.max(0, Math.min(dicairkanPerOrangTotal, shuBersih))
    const hakPerAnggota = shuBersih / members.length
    const cairPerAnggota = totalDicairkan / members.length
    const simpanPerAnggota = hakPerAnggota - cairPerAnggota

    await prisma.$transaction(async (tx) => {
      for (const m of members) {
        await tx.member.update({
          where: { id: m.id },
          data: { saldo_shu: { increment: simpanPerAnggota } },
        })
      }

      if (totalDicairkan > 0) {
        await tx.transaction.create({
          data: {
            property_id: property.id,
            member_id: null,
            tipe: 'PENCAIRAN_SHU',
            nominal: totalDicairkan,
            keterangan: `Pencairan Tunai SHU Massal (${members.length} anggota)`,
          },
        })
      }
    })

    await writeAuditLog(prisma, {
      tenantId: property.tenant_id,
      propertyId: property.id,
      actorId: ctx.user!.id,
      action: 'DISTRIBUTE_MASS_SHU',
      entity: 'Property',
      entityId: property.id,
      afterState: { shuBersih, totalDicairkan, memberCount: members.length },
    })

    revalidatePath('/', 'layout')
    return { success: true }
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : 'Gagal membagikan SHU massal.' }
  }
}

// ==========================================
// 3. LOAN LIFECYCLE (ATOMIC TRANSACTIONS)
// ==========================================

export async function createLoanAction(input: {
  member_id: string
  nominal: number
  tenor: number
  bunga_rate?: number | null
  is_migration?: boolean
  cicilan_ke?: number
}) {
  try {
    const { role, ctx, property } = await requirePropertyAccess([
      'MEMBER',
      'ADMIN',
      'GM',
      'OWNER',
      'SUPER_ADMIN',
    ])
    await verifyTenantSubscription()

    const isManager = ['ADMIN', 'GM', 'OWNER', 'SUPER_ADMIN'].includes(role)
    const targetMemberId = isManager ? input.member_id : ctx.member?.id

    if (!targetMemberId) {
      throw new Error('Profil anggota tidak ditemukan.')
    }

    const member = await prisma.member.findFirst({
      where: { id: targetMemberId, property_id: property.id, deletedAt: null },
    })
    if (!member) throw new Error('Anggota tidak ditemukan di properti ini.')

    const nominal = Number(input.nominal)
    const tenor = Math.max(1, Math.floor(Number(input.tenor)))
    if (nominal <= 0) throw new Error('Nominal pinjaman harus lebih dari 0.')

    const maxLoan = Number(property.max_loan_amount)
    if (!isManager && nominal > maxLoan) {
      throw new Error(`Maksimal pinjaman yang diizinkan adalah Rp ${maxLoan.toLocaleString('id-ID')}.`)
    }
    if (!isManager && tenor > property.max_tenor_months) {
      throw new Error(`Tenor maksimal adalah ${property.max_tenor_months} bulan.`)
    }

    const isMigration = isManager && Boolean(input.is_migration)
    const bungaRate = isManager && input.bunga_rate !== undefined && input.bunga_rate !== null
      ? Number(input.bunga_rate)
      : null

    const loan = await prisma.loan.create({
      data: {
        property_id: property.id,
        member_id: member.id,
        nominal,
        status: isMigration ? 'Approved' : 'Pending',
        tenor,
        cicilan_ke: isMigration ? Math.min(tenor - 1, Math.max(0, Number(input.cicilan_ke || 0))) : 0,
        bunga_rate: bungaRate,
      },
    })

    await writeAuditLog(prisma, {
      tenantId: property.tenant_id,
      propertyId: property.id,
      actorId: ctx.user!.id,
      action: isMigration ? 'CREATE_MIGRATED_LOAN' : 'CREATE_LOAN',
      entity: 'Loan',
      entityId: loan.id,
      afterState: { member: member.nama, nominal, tenor },
    })

    revalidatePath('/', 'layout')
    return { success: true, loanId: loan.id }
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : 'Gagal mengajukan pinjaman.' }
  }
}

export async function updateLoanStatusAction(loanId: string, status: 'Approved' | 'Rejected') {
  try {
    const { ctx, property } = await requirePropertyAccess(['ADMIN', 'GM', 'OWNER', 'SUPER_ADMIN'])
    await verifyTenantSubscription()

    const loan = await prisma.loan.findFirst({
      where: { id: loanId, property_id: property.id },
      include: { member: { select: { nama: true } } },
    })
    if (!loan) throw new Error('Pinjaman tidak ditemukan.')

    await prisma.$transaction(async (tx) => {
      await tx.loan.update({
        where: { id: loan.id },
        data: { status },
      })

      if (status === 'Approved') {
        await tx.transaction.create({
          data: {
            property_id: property.id,
            member_id: loan.member_id,
            tipe: 'PENCAIRAN_PINJAMAN',
            nominal: loan.nominal,
            keterangan: `Pencairan Dana ${loan.member.nama}`,
          },
        })
      }
    })

    await writeAuditLog(prisma, {
      tenantId: property.tenant_id,
      propertyId: property.id,
      actorId: ctx.user!.id,
      action: status === 'Approved' ? 'APPROVE_LOAN' : 'REJECT_LOAN',
      entity: 'Loan',
      entityId: loan.id,
      afterState: { status, nominal: Number(loan.nominal) },
    })

    revalidatePath('/', 'layout')
    return { success: true }
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : 'Gagal memproses pinjaman.' }
  }
}

export async function approveWithKonpensasiAction(newLoanId: string, oldLoanId: string) {
  try {
    const { ctx, property } = await requirePropertyAccess(['ADMIN', 'GM', 'OWNER', 'SUPER_ADMIN'])
    await verifyTenantSubscription()

    const [newLoan, oldLoan] = await Promise.all([
      prisma.loan.findFirst({
        where: { id: newLoanId, property_id: property.id, status: 'Pending' },
        include: { member: { select: { nama: true } } },
      }),
      prisma.loan.findFirst({
        where: { id: oldLoanId, property_id: property.id, status: 'Approved' },
        include: { member: { select: { nama: true } } },
      }),
    ])

    if (!newLoan || !oldLoan) {
      throw new Error('Data pinjaman baru atau lama tidak valid untuk konpensasi.')
    }

    const globalRate = Number(property.bunga_pinjaman)
    const oldRate = oldLoan.bunga_rate !== null ? Number(oldLoan.bunga_rate) : globalRate
    const oldNominal = Number(oldLoan.nominal)
    const sisaBulan = Math.max(0, oldLoan.tenor - oldLoan.cicilan_ke)
    const sisaPokok = (oldNominal / oldLoan.tenor) * sisaBulan
    const totalSisaBunga = oldNominal * (oldRate / 100) * sisaBulan

    await prisma.$transaction(async (tx) => {
      await tx.loan.update({
        where: { id: oldLoan.id },
        data: { status: 'Lunas', cicilan_ke: oldLoan.tenor },
      })

      await tx.transaction.create({
        data: {
          property_id: property.id,
          member_id: oldLoan.member_id,
          tipe: 'PELUNASAN_PINJAMAN',
          nominal: sisaPokok,
          keterangan: `Pelunasan Konpensasi ${oldLoan.member.nama}`,
        },
      })

      if (totalSisaBunga > 0) {
        await tx.transaction.create({
          data: {
            property_id: property.id,
            member_id: oldLoan.member_id,
            tipe: 'PENDAPATAN_BUNGA',
            nominal: totalSisaBunga,
            keterangan: `Bunga Konpensasi ${oldLoan.member.nama} (Rate: ${oldRate}%)`,
          },
        })

        const propFresh = await tx.property.findUnique({
          where: { id: property.id },
          select: { historical_laba: true },
        })
        const hist = ((propFresh?.historical_laba as Record<string, number>) || {})
        const key = getCurrentMonthKey()
        hist[key] = (Number(hist[key]) || 0) + totalSisaBunga

        await tx.property.update({
          where: { id: property.id },
          data: { historical_laba: hist },
        })
      }

      await tx.loan.update({
        where: { id: newLoan.id },
        data: { status: 'Approved' },
      })

      await tx.transaction.create({
        data: {
          property_id: property.id,
          member_id: newLoan.member_id,
          tipe: 'PENCAIRAN_PINJAMAN',
          nominal: newLoan.nominal,
          keterangan: `Pencairan Dana ${newLoan.member.nama}`,
        },
      })
    })

    await writeAuditLog(prisma, {
      tenantId: property.tenant_id,
      propertyId: property.id,
      actorId: ctx.user!.id,
      action: 'APPROVE_LOAN_KONPENSASI',
      entity: 'Loan',
      entityId: newLoan.id,
      afterState: { oldLoanId, sisaPokok, totalSisaBunga, newNominal: Number(newLoan.nominal) },
    })

    revalidatePath('/', 'layout')
    return { success: true, sisaPokok, totalSisaBunga }
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : 'Gagal memproses konpensasi.' }
  }
}

export async function payoffEarlyAction(loanId: string) {
  try {
    const { ctx, property } = await requirePropertyAccess(['ADMIN', 'GM', 'OWNER', 'SUPER_ADMIN'])
    await verifyTenantSubscription()

    const loan = await prisma.loan.findFirst({
      where: { id: loanId, property_id: property.id, status: 'Approved' },
      include: { member: { select: { nama: true } } },
    })
    if (!loan) throw new Error('Pinjaman aktif tidak ditemukan.')

    const globalRate = Number(property.bunga_pinjaman)
    const rateBunga = loan.bunga_rate !== null ? Number(loan.bunga_rate) : globalRate
    const nominal = Number(loan.nominal)
    const sisaBulan = Math.max(0, loan.tenor - loan.cicilan_ke)
    const sisaPokok = (nominal / loan.tenor) * sisaBulan
    const totalSisaBunga = nominal * (rateBunga / 100) * sisaBulan

    await prisma.$transaction(async (tx) => {
      await tx.loan.update({
        where: { id: loan.id },
        data: { status: 'Lunas', cicilan_ke: loan.tenor },
      })

      await tx.transaction.create({
        data: {
          property_id: property.id,
          member_id: loan.member_id,
          tipe: 'PELUNASAN_PINJAMAN',
          nominal: sisaPokok,
          keterangan: `Pelunasan Tunai Dipercepat ${loan.member.nama}`,
        },
      })

      if (totalSisaBunga > 0) {
        await tx.transaction.create({
          data: {
            property_id: property.id,
            member_id: loan.member_id,
            tipe: 'PENDAPATAN_BUNGA',
            nominal: totalSisaBunga,
            keterangan: `Bunga Pelunasan Dipercepat ${loan.member.nama} (Rate: ${rateBunga}%)`,
          },
        })

        const propFresh = await tx.property.findUnique({
          where: { id: property.id },
          select: { historical_laba: true },
        })
        const hist = ((propFresh?.historical_laba as Record<string, number>) || {})
        const key = getCurrentMonthKey()
        hist[key] = (Number(hist[key]) || 0) + totalSisaBunga

        await tx.property.update({
          where: { id: property.id },
          data: { historical_laba: hist },
        })
      }
    })

    await writeAuditLog(prisma, {
      tenantId: property.tenant_id,
      propertyId: property.id,
      actorId: ctx.user!.id,
      action: 'PAYOFF_LOAN_EARLY',
      entity: 'Loan',
      entityId: loan.id,
      afterState: { sisaPokok, totalSisaBunga },
    })

    revalidatePath('/', 'layout')
    return { success: true, sisaPokok, totalSisaBunga }
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : 'Gagal melunasi pinjaman.' }
  }
}

export async function deleteLoanAction(loanId: string) {
  try {
    const { ctx, property } = await requirePropertyAccess(['ADMIN', 'GM', 'OWNER', 'SUPER_ADMIN'])
    await verifyTenantSubscription()

    const loan = await prisma.loan.findFirst({
      where: { id: loanId, property_id: property.id },
    })
    if (!loan) throw new Error('Pinjaman tidak ditemukan.')

    await prisma.$transaction(async (tx) => {
      await tx.loan.delete({ where: { id: loan.id } })
      await tx.transaction.deleteMany({
        where: {
          property_id: property.id,
          member_id: loan.member_id,
          tipe: 'PENCAIRAN_PINJAMAN',
          nominal: loan.nominal,
        },
      })
    })

    await writeAuditLog(prisma, {
      tenantId: property.tenant_id,
      propertyId: property.id,
      actorId: ctx.user!.id,
      action: 'DELETE_LOAN',
      entity: 'Loan',
      entityId: loan.id,
      beforeState: { nominal: Number(loan.nominal), status: loan.status },
    })

    revalidatePath('/', 'layout')
    return { success: true }
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : 'Gagal menghapus pinjaman.' }
  }
}

// ==========================================
// 4. MONTHLY MASS CLOSING (TUTUP BUKU)
// ==========================================

export async function processAllSimpananWajibAction() {
  try {
    const { ctx, property } = await requirePropertyAccess(['ADMIN', 'GM', 'OWNER', 'SUPER_ADMIN'])
    await verifyTenantSubscription()

    const currentMonth = new Date().toISOString().slice(0, 7)
    if (property.last_posted_simpanan_month === currentMonth) {
      throw new Error('Simpanan wajib untuk bulan ini SUDAH diproses sebelumnya!')
    }

    const nominalBulanan = Number(property.simpanan_wajib_bulanan)
    const activeMembers = await prisma.member.findMany({
      where: { property_id: property.id, status: 'Aktif', deletedAt: null },
    })

    if (activeMembers.length === 0) {
      throw new Error('Tidak ada anggota aktif untuk diproses.')
    }

    await prisma.$transaction(async (tx) => {
      for (const m of activeMembers) {
        await tx.member.update({
          where: { id: m.id },
          data: { saldo_wajib: { increment: nominalBulanan } },
        })
        await tx.transaction.create({
          data: {
            property_id: property.id,
            member_id: m.id,
            tipe: 'SIMPANAN_WAJIB',
            nominal: nominalBulanan,
            keterangan: 'Simpanan Wajib Bulanan',
          },
        })
      }

      await tx.property.update({
        where: { id: property.id },
        data: { last_posted_simpanan_month: currentMonth },
      })
    })

    await writeAuditLog(prisma, {
      tenantId: property.tenant_id,
      propertyId: property.id,
      actorId: ctx.user!.id,
      action: 'PROCESS_MASS_SIMPANAN_WAJIB',
      entity: 'Property',
      entityId: property.id,
      afterState: { month: currentMonth, count: activeMembers.length, nominalBulanan },
    })

    revalidatePath('/', 'layout')
    return { success: true, count: activeMembers.length }
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : 'Gagal memproses setoran wajib.' }
  }
}

export async function processAllInstallmentsAction() {
  try {
    const { ctx, property } = await requirePropertyAccess(['ADMIN', 'GM', 'OWNER', 'SUPER_ADMIN'])
    await verifyTenantSubscription()

    const currentMonth = new Date().toISOString().slice(0, 7)
    if (property.last_posted_cicilan_month === currentMonth) {
      throw new Error('Cicilan pinjaman untuk bulan ini SUDAH diproses sebelumnya!')
    }

    const activeLoans = await prisma.loan.findMany({
      where: {
        property_id: property.id,
        status: 'Approved',
      },
      include: { member: { select: { nama: true } } },
    })

    const eligibleLoans = activeLoans.filter((l) => l.cicilan_ke < l.tenor)
    if (eligibleLoans.length === 0) {
      throw new Error('Tidak ada pinjaman aktif yang perlu diproses bulan ini.')
    }

    const globalRate = Number(property.bunga_pinjaman)
    let totalBungaBulanIni = 0

    await prisma.$transaction(async (tx) => {
      for (const l of eligibleLoans) {
        const nominal = Number(l.nominal)
        const rate = l.bunga_rate !== null ? Number(l.bunga_rate) : globalRate
        const pokok = nominal / l.tenor
        const bunga = nominal * (rate / 100)
        if (bunga > 0) totalBungaBulanIni += bunga

        const nextCicilan = l.cicilan_ke + 1
        const isLunas = nextCicilan >= l.tenor

        await tx.loan.update({
          where: { id: l.id },
          data: {
            cicilan_ke: nextCicilan,
            status: isLunas ? 'Lunas' : 'Approved',
          },
        })

        await tx.transaction.create({
          data: {
            property_id: property.id,
            member_id: l.member_id,
            tipe: 'CICILAN_PINJAMAN',
            nominal: pokok,
            keterangan: `Cicilan Pokok ${l.member.nama}`,
          },
        })

        if (bunga > 0) {
          await tx.transaction.create({
            data: {
              property_id: property.id,
              member_id: l.member_id,
              tipe: 'PENDAPATAN_BUNGA',
              nominal: bunga,
              keterangan: `Pendapatan Bunga ${l.member.nama} (Rate: ${bunga}%)`,
            },
          })
        }
      }

      const hist = ((property.historical_laba as Record<string, number>) || {})
      if (totalBungaBulanIni > 0) {
        const key = getCurrentMonthKey()
        hist[key] = (Number(hist[key]) || 0) + totalBungaBulanIni
      }

      await tx.property.update({
        where: { id: property.id },
        data: {
          last_posted_cicilan_month: currentMonth,
          historical_laba: hist,
        },
      })
    })

    await writeAuditLog(prisma, {
      tenantId: property.tenant_id,
      propertyId: property.id,
      actorId: ctx.user!.id,
      action: 'PROCESS_MASS_INSTALLMENTS',
      entity: 'Property',
      entityId: property.id,
      afterState: { month: currentMonth, count: eligibleLoans.length, totalBungaBulanIni },
    })

    revalidatePath('/', 'layout')
    return { success: true, count: eligibleLoans.length }
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : 'Gagal memproses cicilan pinjaman.' }
  }
}

// ==========================================
// 5. DEPARTMENTS, EXPENSES, HISTORICAL LABA, ROLLBACK
// ==========================================

export async function updateDepartmentsAction(departments: string[]) {
  try {
    const { property } = await requirePropertyAccess(['ADMIN', 'GM', 'OWNER', 'SUPER_ADMIN'])
    await verifyTenantSubscription()

    await prisma.property.update({
      where: { id: property.id },
      data: { departments },
    })

    revalidatePath('/', 'layout')
    return { success: true }
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : 'Gagal update departemen.' }
  }
}

export async function addExpenseAction(keterangan: string, nominal: number) {
  try {
    const { ctx, property } = await requirePropertyAccess(['ADMIN', 'GM', 'OWNER', 'SUPER_ADMIN'])
    await verifyTenantSubscription()

    const tanggal = new Date().toISOString().split('T')[0]
    await prisma.$transaction(async (tx) => {
      await tx.expense.create({
        data: {
          property_id: property.id,
          keterangan: keterangan.trim(),
          nominal: Number(nominal),
          tanggal,
        },
      })
      await tx.transaction.create({
        data: {
          property_id: property.id,
          member_id: null,
          tipe: 'PENGELUARAN_OPERASIONAL',
          nominal: Number(nominal),
          keterangan: keterangan.trim(),
        },
      })
    })

    await writeAuditLog(prisma, {
      tenantId: property.tenant_id,
      propertyId: property.id,
      actorId: ctx.user!.id,
      action: 'ADD_EXPENSE',
      entity: 'Expense',
      entityId: property.id,
      afterState: { keterangan, nominal },
    })

    revalidatePath('/', 'layout')
    return { success: true }
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : 'Gagal mencatat pengeluaran.' }
  }
}

export async function updateHistoricalLabaAction(monthKey: string, nominal: number) {
  try {
    const { property } = await requirePropertyAccess(['ADMIN', 'GM', 'OWNER', 'SUPER_ADMIN'])
    await verifyTenantSubscription()

    const hist = ((property.historical_laba as Record<string, number>) || {})
    hist[monthKey] = Number(nominal)

    await prisma.property.update({
      where: { id: property.id },
      data: { historical_laba: hist },
    })

    revalidatePath('/', 'layout')
    return { success: true }
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : 'Gagal menyimpan laba historis.' }
  }
}

export async function deleteTransactionAction(txId: string) {
  try {
    const { ctx, property } = await requirePropertyAccess(['ADMIN', 'GM', 'OWNER', 'SUPER_ADMIN'])
    await verifyTenantSubscription()

    const txRow = await prisma.transaction.findFirst({
      where: { id: txId, property_id: property.id },
    })
    if (!txRow) throw new Error('Transaksi tidak ditemukan.')

    await prisma.$transaction(async (tx) => {
      if (txRow.member_id && txRow.tipe === 'SIMPANAN_WAJIB') {
        await tx.member.update({
          where: { id: txRow.member_id },
          data: { saldo_wajib: { decrement: txRow.nominal } },
        })
      }
      await tx.transaction.delete({ where: { id: txRow.id } })
    })

    await writeAuditLog(prisma, {
      tenantId: property.tenant_id,
      propertyId: property.id,
      actorId: ctx.user!.id,
      action: 'DELETE_TRANSACTION',
      entity: 'Transaction',
      entityId: txRow.id,
      beforeState: { tipe: txRow.tipe, nominal: Number(txRow.nominal) },
    })

    revalidatePath('/', 'layout')
    return { success: true }
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : 'Gagal menghapus transaksi.' }
  }
}

export async function updateMemberProfileAction(
  memberId: string,
  input: {
    nik?: string
    email?: string
    nama: string
    departemen: string
    status: 'Aktif' | 'Inaktif'
    app_role?: 'MEMBER' | 'ADMIN'
  }
) {
  try {
    const { ctx, property } = await requirePropertyAccess(['ADMIN', 'GM', 'OWNER', 'SUPER_ADMIN'])
    await verifyTenantSubscription()

    const member = await prisma.member.findFirst({
      where: { id: memberId, property_id: property.id, deletedAt: null },
    })
    if (!member) throw new Error('Anggota tidak ditemukan di properti ini.')

    if (member.status === 'Inaktif' && input.status === 'Aktif') {
      await verifyMemberLimit(property.tenant_id, 1)
    }

    const nextNik =
      input.nik !== undefined
        ? input.nik.trim().toLowerCase().replace(/\s+/g, '') || null
        : member.nik

    if (nextNik && nextNik !== member.nik) {
      const nikDuplicate = await prisma.member.findFirst({
        where: { property_id: property.id, nik: nextNik, deletedAt: null, id: { not: member.id } },
        select: { id: true },
      })
      if (nikDuplicate) throw new Error(`NIK "${nextNik}" sudah dipakai anggota lain.`)
    }

    const nextEmail =
      input.email !== undefined ? input.email.trim().toLowerCase() || null : member.email
    if (nextEmail && !nextEmail.includes('@')) {
      throw new Error('Format email tidak valid.')
    }

    if (nextEmail && nextEmail !== member.email) {
      const existingUser = await prisma.user.findUnique({
        where: { email: nextEmail },
        select: { id: true },
      })
      if (existingUser && existingUser.id !== member.user_id) {
        throw new Error(`Email "${nextEmail}" sudah digunakan akun lain di sistem.`)
      }
    }

    const nextRole = input.app_role === 'ADMIN' ? 'ADMIN' : 'MEMBER'

    if (member.auth_id && process.env.SUPABASE_SERVICE_ROLE_KEY) {
      const authUpdatePayload: {
        email?: string
        email_confirm?: boolean
        app_metadata: { koperasi_role: string; tenant_id: string }
      } = {
        app_metadata: { koperasi_role: nextRole, tenant_id: property.tenant_id },
      }
      if (nextEmail && nextEmail !== member.email) {
        authUpdatePayload.email = nextEmail
        authUpdatePayload.email_confirm = true
      }
      const { error: authUpdErr } = await supabaseAdmin.auth.admin.updateUserById(
        member.auth_id,
        authUpdatePayload
      )
      if (authUpdErr && nextEmail && nextEmail !== member.email) {
        throw new Error(`Gagal mengubah email login: ${authUpdErr.message}`)
      }
    }

    await prisma.$transaction(async (tx) => {
      await tx.member.update({
        where: { id: member.id },
        data: {
          nik: nextNik,
          email: nextEmail,
          nama: input.nama.trim(),
          departemen: input.departemen.trim() || 'Umum',
          status: input.status,
          app_role: nextRole,
        },
      })
      if (member.user_id) {
        await tx.user.update({
          where: { id: member.user_id },
          data: {
            name: input.nama.trim(),
            app_role: nextRole,
            ...(nextEmail ? { email: nextEmail } : {}),
          },
        })
      }
    })

    await writeAuditLog(prisma, {
      tenantId: property.tenant_id,
      propertyId: property.id,
      actorId: ctx.user!.id,
      action: 'UPDATE_MEMBER_PROFILE',
      entity: 'Member',
      entityId: member.id,
      beforeState: {
        nik: member.nik,
        email: member.email,
        nama: member.nama,
        departemen: member.departemen,
        status: member.status,
      },
      afterState: {
        nik: nextNik,
        email: nextEmail,
        nama: input.nama.trim(),
        departemen: input.departemen,
        status: input.status,
      },
    })

    revalidatePath('/', 'layout')
    return { success: true }
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : 'Gagal memperbarui anggota.' }
  }
}

export async function provisionMemberAuthAction(memberId: string, email: string) {
  try {
    const { ctx, property } = await requirePropertyAccess(['ADMIN', 'GM', 'OWNER', 'SUPER_ADMIN'])
    await verifyTenantSubscription()

    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error('SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi di server.')
    }

    const cleanEmail = email.trim().toLowerCase()
    if (!cleanEmail || !cleanEmail.includes('@')) {
      throw new Error('Masukkan alamat email yang valid.')
    }

    const member = await prisma.member.findFirst({
      where: { id: memberId, property_id: property.id, deletedAt: null },
    })
    if (!member) throw new Error('Anggota tidak ditemukan.')

    const tempPin = generateTemporaryPin()
    let authId = member.auth_id

    if (authId) {
      const { error: updErr } = await supabaseAdmin.auth.admin.updateUserById(authId, {
        email: cleanEmail,
        password: tempPin,
        email_confirm: true,
        user_metadata: { full_name: member.nama, needs_password_reset: true },
        app_metadata: { koperasi_role: member.app_role, tenant_id: property.tenant_id },
      })
      if (updErr) throw new Error(updErr.message)

      await prisma.member.update({
        where: { id: member.id },
        data: { email: cleanEmail, is_first_login: true },
      })
    } else {
      const existingUser = await prisma.user.findUnique({ where: { email: cleanEmail } })
      if (existingUser) {
        throw new Error(`Email "${cleanEmail}" sudah terdaftar di sistem.`)
      }

      const { data: authData, error: authErr } = await supabaseAdmin.auth.admin.createUser({
        email: cleanEmail,
        password: tempPin,
        email_confirm: true,
        user_metadata: { full_name: member.nama, needs_password_reset: true },
        app_metadata: { koperasi_role: member.app_role, tenant_id: property.tenant_id },
      })
      if (authErr || !authData.user) {
        throw new Error(authErr?.message || 'Gagal membuat akun login anggota.')
      }

      authId = authData.user.id
      try {
        await prisma.$transaction(async (tx) => {
          const u = await tx.user.create({
            data: {
              tenant_id: property.tenant_id,
              auth_id: authId!,
              email: cleanEmail,
              name: member.nama,
              app_role: member.app_role,
            },
          })
          await tx.member.update({
            where: { id: member.id },
            data: {
              email: cleanEmail,
              user_id: u.id,
              auth_id: authId!,
              is_first_login: true,
            },
          })
        })
      } catch (dbErr) {
        await supabaseAdmin.auth.admin.deleteUser(authId).catch(() => {})
        throw dbErr
      }
    }

    await writeAuditLog(prisma, {
      tenantId: property.tenant_id,
      propertyId: property.id,
      actorId: ctx.user!.id,
      action: 'PROVISION_MEMBER_PORTAL',
      entity: 'Member',
      entityId: member.id,
      afterState: { email: cleanEmail },
    })

    revalidatePath('/', 'layout')
    return { success: true, tempPin, email: cleanEmail }
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : 'Gagal membuat akses login.' }
  }
}

export async function deleteMemberAction(memberId: string) {
  try {
    const { ctx, property } = await requirePropertyAccess(['ADMIN', 'GM', 'OWNER', 'SUPER_ADMIN'])
    await verifyTenantSubscription()

    const member = await prisma.member.findFirst({
      where: { id: memberId, property_id: property.id, deletedAt: null },
      include: { loans: { where: { status: 'Approved' }, select: { id: true } } },
    })
    if (!member) throw new Error('Anggota tidak ditemukan.')
    if (member.loans.length > 0) {
      throw new Error('Tidak dapat menghapus anggota yang masih memiliki pinjaman aktif (Approved). Lunasi atau ubah status menjadi Inaktif.')
    }

    await prisma.member.update({
      where: { id: member.id },
      data: { deletedAt: new Date(), status: 'Inaktif' },
    })

    await writeAuditLog(prisma, {
      tenantId: property.tenant_id,
      propertyId: property.id,
      actorId: ctx.user!.id,
      action: 'ARCHIVE_MEMBER',
      entity: 'Member',
      entityId: member.id,
      beforeState: { nik: member.nik, nama: member.nama },
    })

    revalidatePath('/', 'layout')
    return { success: true }
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : 'Gagal menghapus anggota.' }
  }
}

export async function bulkImportMembersAction(
  rows: Array<{
    nik?: string
    nama: string
    email?: string
    departemen?: string
    status?: 'Aktif' | 'Inaktif'
    saldo_pokok?: number
    saldo_wajib?: number
    saldo_shu?: number
  }>
) {
  try {
    const { ctx, property } = await requirePropertyAccess(['ADMIN', 'GM', 'OWNER', 'SUPER_ADMIN'])
    await verifyTenantSubscription()

    const cleaned = rows
      .map((r) => ({
        nik: String(r.nik || '').trim().toLowerCase().replace(/\s+/g, '') || null,
        nama: String(r.nama || '').trim(),
        email: r.email && String(r.email).includes('@') ? String(r.email).trim().toLowerCase() : null,
        departemen: String(r.departemen || 'Umum').trim() || 'Umum',
        status: (r.status === 'Inaktif' ? 'Inaktif' : 'Aktif') as 'Aktif' | 'Inaktif',
        saldo_pokok: Math.max(0, Number(r.saldo_pokok || 0)),
        saldo_wajib: Math.max(0, Number(r.saldo_wajib || 0)),
        saldo_shu: Math.max(0, Number(r.saldo_shu || 0)),
      }))
      .filter((r) => r.nama)

    if (cleaned.length === 0) {
      throw new Error('Tidak ada baris data valid (minimal NAMA wajib diisi).')
    }

    const existing = await prisma.member.findMany({
      where: { property_id: property.id, deletedAt: null },
      select: { nik: true, email: true, nama: true },
    })
    const existingNiks = new Set(existing.map((m) => m.nik?.toLowerCase()).filter(Boolean))
    const existingEmails = new Set(existing.map((m) => m.email?.toLowerCase()).filter(Boolean))

    const toInsert = cleaned.filter((r) => {
      if (r.nik && existingNiks.has(r.nik)) return false
      if (r.email && existingEmails.has(r.email)) return false
      return true
    })
    if (toInsert.length === 0) {
      throw new Error('Semua data anggota pada file sudah terdaftar di properti ini.')
    }

    const activeIncoming = toInsert.filter((r) => r.status === 'Aktif').length
    if (activeIncoming > 0) {
      await verifyMemberLimit(property.tenant_id, activeIncoming)
    }

    await prisma.$transaction(async (tx) => {
      await tx.member.createMany({
        data: toInsert.map((r) => ({
          property_id: property.id,
          nik: r.nik,
          email: r.email,
          nama: r.nama,
          departemen: r.departemen,
          status: r.status,
          app_role: 'MEMBER',
          saldo_pokok: r.saldo_pokok,
          saldo_wajib: r.saldo_wajib,
          saldo_shu: r.saldo_shu,
        })),
        skipDuplicates: true,
      })
    })

    await writeAuditLog(prisma, {
      tenantId: property.tenant_id,
      propertyId: property.id,
      actorId: ctx.user!.id,
      action: 'BULK_IMPORT_MEMBERS',
      entity: 'Member',
      entityId: property.id,
      afterState: { imported: toInsert.length, skipped: cleaned.length - toInsert.length },
    })

    revalidatePath('/', 'layout')
    return { success: true, imported: toInsert.length, skipped: cleaned.length - toInsert.length }
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : 'Gagal mengimpor data anggota.' }
  }
}

export async function bulkProvisionMemberAuthAction(
  memberIds: string[],
  mode: 'activate_only' | 'activate_and_reset' = 'activate_only'
) {
  try {
    const { ctx, property } = await requirePropertyAccess(['ADMIN', 'GM', 'OWNER', 'SUPER_ADMIN'])
    await verifyTenantSubscription()

    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error('SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi di server.')
    }

    const members = await prisma.member.findMany({
      where: {
        property_id: property.id,
        deletedAt: null,
        status: 'Aktif',
        ...(memberIds.length > 0 ? { id: { in: memberIds } } : {}),
      },
      orderBy: { nama: 'asc' },
    })

    const results: Array<{
      id: string
      nik: string
      nama: string
      email: string
      tempPin: string
      action: 'created' | 'reset'
    }> = []
    const skipped: Array<{ nama: string; reason: string }> = []

    for (const member of members) {
      const cleanEmail = member.email?.trim().toLowerCase() || ''
      if (!cleanEmail || !cleanEmail.includes('@')) {
        skipped.push({ nama: member.nama, reason: 'Email belum diisi' })
        continue
      }

      if (mode === 'activate_only' && member.auth_id) {
        continue
      }

      const tempPin = generateTemporaryPin()

      try {
        if (member.auth_id) {
          const { error: updErr } = await supabaseAdmin.auth.admin.updateUserById(member.auth_id, {
            email: cleanEmail,
            password: tempPin,
            email_confirm: true,
            user_metadata: { full_name: member.nama, needs_password_reset: true },
            app_metadata: { koperasi_role: member.app_role, tenant_id: property.tenant_id },
          })
          if (updErr) throw new Error(updErr.message)

          await prisma.member.update({
            where: { id: member.id },
            data: { email: cleanEmail, is_first_login: true },
          })

          results.push({
            id: member.id,
            nik: member.nik || '',
            nama: member.nama,
            email: cleanEmail,
            tempPin,
            action: 'reset',
          })
        } else {
          const existingUser = await prisma.user.findUnique({ where: { email: cleanEmail } })
          if (existingUser) {
            skipped.push({ nama: member.nama, reason: `Email ${cleanEmail} sudah terpakai` })
            continue
          }

          const { data: authData, error: authErr } = await supabaseAdmin.auth.admin.createUser({
            email: cleanEmail,
            password: tempPin,
            email_confirm: true,
            user_metadata: { full_name: member.nama, needs_password_reset: true },
            app_metadata: { koperasi_role: member.app_role, tenant_id: property.tenant_id },
          })
          if (authErr || !authData.user) {
            throw new Error(authErr?.message || 'Gagal membuat akun auth.')
          }

          const newAuthId = authData.user.id
          try {
            await prisma.$transaction(async (tx) => {
              const u = await tx.user.create({
                data: {
                  tenant_id: property.tenant_id,
                  auth_id: newAuthId,
                  email: cleanEmail,
                  name: member.nama,
                  app_role: member.app_role,
                },
              })
              await tx.member.update({
                where: { id: member.id },
                data: {
                  email: cleanEmail,
                  user_id: u.id,
                  auth_id: newAuthId,
                  is_first_login: true,
                },
              })
            })
          } catch (dbErr) {
            await supabaseAdmin.auth.admin.deleteUser(newAuthId).catch(() => {})
            throw dbErr
          }

          results.push({
            id: member.id,
            nik: member.nik || '',
            nama: member.nama,
            email: cleanEmail,
            tempPin,
            action: 'created',
          })
        }
      } catch (itemErr) {
        skipped.push({
          nama: member.nama,
          reason: itemErr instanceof Error ? itemErr.message : 'Gagal aktivasi',
        })
      }
    }

    if (results.length > 0) {
      await writeAuditLog(prisma, {
        tenantId: property.tenant_id,
        propertyId: property.id,
        actorId: ctx.user!.id,
        action: 'BULK_PROVISION_MEMBER_PORTAL',
        entity: 'Member',
        entityId: property.id,
        afterState: {
          mode,
          activated_or_reset: results.length,
          skipped: skipped.length,
        },
      })
    }

    revalidatePath('/', 'layout')
    return { success: true, results, skipped }
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Gagal menjalankan aktivasi massal.',
      results: [],
      skipped: [],
    }
  }
}

export async function getAuditLogsAction() {
  const { role, ctx, property } = await requirePropertyAccess(['ADMIN', 'GM', 'OWNER', 'SUPER_ADMIN'])
  const logs = await prisma.auditLog.findMany({
    where:
      role === 'SUPER_ADMIN' || role === 'OWNER'
        ? { tenant_id: ctx.tenantId! }
        : { property_id: property.id },
    orderBy: { created_at: 'desc' },
    take: 100,
  })

  return logs.map((l) => ({
    id: l.id,
    action: l.action,
    entity: l.entity,
    entity_id: l.entity_id,
    actor_id: l.actor_id,
    after_state: l.after_state,
    before_state: l.before_state,
    created_at: l.created_at.toISOString(),
  }))
}
