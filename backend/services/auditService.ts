import crypto from 'node:crypto';
import { auditLogModel } from '../models/auditLogModel.ts';
import type { AuditLogDTO, PaginationMeta, UserDTO } from '../models/types.ts';

export const auditService = {
  log(actor: Pick<UserDTO, 'id' | 'email'>, action: string, entity: string, entityId: string, summary: string): void {
    auditLogModel.record({
      id: crypto.randomUUID(),
      actorId: actor.id,
      actorEmail: actor.email,
      action,
      entity,
      entityId,
      summary,
      createdAt: new Date().toISOString(),
    });
  },

  list(actor: UserDTO, page: number, limit: number): { data: AuditLogDTO[]; meta: PaginationMeta } {
    const scopeActorId = actor.role === 'admin' ? null : actor.id;
    return auditLogModel.list(scopeActorId, page, limit);
  },
};
