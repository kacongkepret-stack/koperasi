import type { Prisma } from '@prisma/client'

type AuditClient = {
  auditLog: {
    create: (args: {
      data: {
        tenant_id: string
        property_id?: string | null
        actor_id: string
        action: string
        entity: string
        entity_id: string
        before_state?: Prisma.InputJsonValue
        after_state?: Prisma.InputJsonValue
      }
    }) => Promise<unknown>
  }
}

export async function writeAuditLog(
  client: AuditClient,
  params: {
    tenantId: string
    propertyId?: string | null
    actorId: string
    action: string
    entity: string
    entityId: string
    beforeState?: unknown
    afterState?: unknown
  }
) {
  try {
    await client.auditLog.create({
      data: {
        tenant_id: params.tenantId,
        property_id: params.propertyId ?? null,
        actor_id: params.actorId,
        action: params.action,
        entity: params.entity,
        entity_id: params.entityId,
        before_state: params.beforeState as Prisma.InputJsonValue | undefined,
        after_state: params.afterState as Prisma.InputJsonValue | undefined,
      },
    })
  } catch (err) {
    console.error('[AuditLog] Failed to write audit log:', err)
  }
}
