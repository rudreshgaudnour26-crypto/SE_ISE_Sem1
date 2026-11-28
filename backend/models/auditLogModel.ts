import { getDatabase } from '../config/database.ts';
import type { AuditLogDTO, PaginationMeta } from './types.ts';

interface AuditRow {
  id: string;
  actor_id: string;
  actor_email: string;
  action: string;
  entity: string;
  entity_id: string;
  summary: string;
  created_at: string;
}

function mapAudit(row: AuditRow): AuditLogDTO {
  return {
    id: row.id,
    actorId: row.actor_id,
    actorEmail: row.actor_email,
    action: row.action,
    entity: row.entity,
    entityId: row.entity_id,
    summary: row.summary,
    createdAt: row.created_at,
  };
}

export const auditLogModel = {
  record(entry: AuditLogDTO): void {
    const db = getDatabase();
    db.prepare(
      `INSERT INTO audit_logs (id, actor_id, actor_email, action, entity, entity_id, summary, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      entry.id,
      entry.actorId,
      entry.actorEmail,
      entry.action,
      entry.entity,
      entry.entityId,
      entry.summary,
      entry.createdAt
    );
  },

  list(actorId: string | null, page: number, limit: number): { data: AuditLogDTO[]; meta: PaginationMeta } {
    const db = getDatabase();
    const offset = (page - 1) * limit;
    const whereSql = actorId ? 'WHERE actor_id = ?' : '';
    const countParams = actorId ? [actorId] : [];
    const totalRow = db
      .prepare(`SELECT COUNT(*) as cnt FROM audit_logs ${whereSql}`)
      .get(...countParams) as { cnt: number };

    const rows = db
      .prepare(`SELECT * FROM audit_logs ${whereSql} ORDER BY created_at DESC LIMIT ? OFFSET ?`)
      .all(...countParams, limit, offset) as unknown as AuditRow[];

    return {
      data: rows.map(mapAudit),
      meta: {
        page,
        limit,
        total: totalRow.cnt,
        totalPages: Math.max(1, Math.ceil(totalRow.cnt / limit)),
      },
    };
  },
};
