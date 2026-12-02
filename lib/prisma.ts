import { PrismaClient } from '@prisma/client'

const prismaClientSingleton = () => {
  if (process.env.DATABASE_URL) {
    let dbUrl = process.env.DATABASE_URL.replace(/['"]/g, '').trim()
    if (dbUrl.includes(':6543') && !dbUrl.includes('pgbouncer=')) {
      dbUrl += (dbUrl.includes('?') ? '&' : '?') + 'pgbouncer=true'
    }
    process.env.DATABASE_URL = dbUrl
  }
  if (process.env.DIRECT_URL) {
    process.env.DIRECT_URL = process.env.DIRECT_URL.replace(/['"]/g, '').trim()
  }
  return new PrismaClient()
}

export type ExtendedPrismaClient = ReturnType<typeof prismaClientSingleton>

declare global {
  var prismaGlobal: undefined | ExtendedPrismaClient
}

export const prisma = globalThis.prismaGlobal ?? prismaClientSingleton()

if (process.env.NODE_ENV !== 'production') globalThis.prismaGlobal = prisma
