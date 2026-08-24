import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import type { AdminAuditLogDto, PaginatedAuditLogsDto } from '@apiguard/shared-types';

export interface AuditQueryFilter {
  action?: string;
  resourceType?: string;
  actorUserId?: string;
  page?: number;
  limit?: number;
}

@Injectable()
export class AuditRepository {
  constructor(private readonly db: DatabaseService) {}

  async create(entry: {
    actorUserId?: string;
    actorEmail?: string;
    actorRole?: string;
    action: string;
    resourceType: string;
    resourceId?: string;
    details?: Record<string, unknown>;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<AdminAuditLogDto> {
    const query = `
      INSERT INTO admin_audit_logs (
        actor_user_id, actor_email, actor_role, action, resource_type, resource_id, details, ip_address, user_agent
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING 
        id,
        actor_user_id as "actorUserId",
        actor_email as "actorEmail",
        actor_role as "actorRole",
        action,
        resource_type as "resourceType",
        resource_id as "resourceId",
        details,
        ip_address as "ipAddress",
        user_agent as "userAgent",
        created_at as "createdAt"
    `;

    const values = [
      entry.actorUserId || null,
      entry.actorEmail || null,
      entry.actorRole || null,
      entry.action,
      entry.resourceType,
      entry.resourceId || null,
      JSON.stringify(entry.details || {}),
      entry.ipAddress || null,
      entry.userAgent || null,
    ];

    const result = await this.db.query(query, values);
    const row = result.rows[0];
    return {
      id: row.id,
      actorUserId: row.actorUserId,
      actorEmail: row.actorEmail,
      actorRole: row.actorRole,
      action: row.action,
      resourceType: row.resourceType,
      resourceId: row.resourceId,
      details: row.details,
      ipAddress: row.ipAddress,
      userAgent: row.userAgent,
      createdAt: new Date(row.createdAt).toISOString(),
    };
  }

  async findAll(filter: AuditQueryFilter = {}): Promise<PaginatedAuditLogsDto> {
    const conditions: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (filter.action) {
      conditions.push(`action = $${paramIndex++}`);
      values.push(filter.action);
    }
    if (filter.resourceType) {
      conditions.push(`resource_type = $${paramIndex++}`);
      values.push(filter.resourceType);
    }
    if (filter.actorUserId) {
      conditions.push(`actor_user_id = $${paramIndex++}`);
      values.push(filter.actorUserId);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countQuery = `SELECT COUNT(*) as total FROM admin_audit_logs ${whereClause}`;
    const countResult = await this.db.query(countQuery, values);
    const total = parseInt(countResult.rows[0]?.total || '0', 10);

    const page = Math.max(1, filter.page || 1);
    const limit = Math.max(1, Math.min(filter.limit || 50, 100));
    const offset = (page - 1) * limit;

    const dataQuery = `
      SELECT 
        id,
        actor_user_id as "actorUserId",
        actor_email as "actorEmail",
        actor_role as "actorRole",
        action,
        resource_type as "resourceType",
        resource_id as "resourceId",
        details,
        ip_address as "ipAddress",
        user_agent as "userAgent",
        created_at as "createdAt"
      FROM admin_audit_logs
      ${whereClause}
      ORDER BY created_at DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;

    values.push(limit, offset);
    const result = await this.db.query(dataQuery, values);

    const items: AdminAuditLogDto[] = result.rows.map((row) => ({
      id: row.id,
      actorUserId: row.actorUserId,
      actorEmail: row.actorEmail,
      actorRole: row.actorRole,
      action: row.action,
      resourceType: row.resourceType,
      resourceId: row.resourceId,
      details: row.details,
      ipAddress: row.ipAddress,
      userAgent: row.userAgent,
      createdAt: new Date(row.createdAt).toISOString(),
    }));

    return { items, total, page, limit };
  }
}
