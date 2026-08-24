import { Injectable } from '@nestjs/common';
import { AuditRepository, AuditQueryFilter } from '../repositories/audit.repository';
import type { PaginatedAuditLogsDto, AdminAuditLogDto } from '@apiguard/shared-types';

@Injectable()
export class AdminAuditService {
  constructor(private readonly auditRepo: AuditRepository) {}

  async getAuditLogs(filter: AuditQueryFilter = {}): Promise<PaginatedAuditLogsDto> {
    return this.auditRepo.findAll(filter);
  }

  async recordAction(entry: {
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
    return this.auditRepo.create(entry);
  }
}
