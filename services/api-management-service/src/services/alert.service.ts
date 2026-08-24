import { Injectable, NotFoundException } from '@nestjs/common';
import { AlertRepository } from '../repositories/alert.repository';
import { AuditRepository } from '../repositories/audit.repository';
import { createLogger, StructuredLogger } from '@apiguard/shared-logger';
import type {
  AlertRuleDto,
  AlertIncidentDto,
  CreateAlertRuleFormData,
  AlertsResponseDto,
} from '@apiguard/shared-types';

@Injectable()
export class AlertService {
  private logger: StructuredLogger;

  constructor(
    private readonly alertRepo: AlertRepository,
    private readonly auditRepo: AuditRepository
  ) {
    this.logger = createLogger('alert-service');
  }

  async getAlerts(): Promise<AlertsResponseDto> {
    const [rules, incidents] = await Promise.all([
      this.alertRepo.findAllRules(),
      this.alertRepo.findAllIncidents(),
    ]);

    return { rules, incidents };
  }

  async createRule(
    dto: CreateAlertRuleFormData,
    actor?: { userId?: string; email?: string; role?: string; ip?: string; userAgent?: string }
  ): Promise<AlertRuleDto> {
    const created = await this.alertRepo.createRule(dto);

    await this.auditRepo.create({
      actorUserId: actor?.userId,
      actorEmail: actor?.email,
      actorRole: actor?.role,
      action: 'CREATE_ALERT_RULE',
      resourceType: 'ALERT_RULE',
      resourceId: created.id,
      details: { name: created.name, metric: created.metric },
      ipAddress: actor?.ip,
      userAgent: actor?.userAgent,
    });

    this.logger.info('Created alert rule', { ruleId: created.id, name: created.name });
    return created;
  }

  async acknowledgeIncident(
    incidentId: string,
    user = 'admin@apiguard.dev',
    actor?: { userId?: string; email?: string; role?: string; ip?: string; userAgent?: string }
  ): Promise<AlertIncidentDto> {
    const acked = await this.alertRepo.acknowledgeIncident(incidentId, user);

    await this.auditRepo.create({
      actorUserId: actor?.userId,
      actorEmail: actor?.email,
      actorRole: actor?.role,
      action: 'ACKNOWLEDGE_ALERT_INCIDENT',
      resourceType: 'ALERT_INCIDENT',
      resourceId: incidentId,
      details: { acknowledgedBy: user },
      ipAddress: actor?.ip,
      userAgent: actor?.userAgent,
    });

    return acked;
  }

  async resolveIncident(
    incidentId: string,
    user = 'admin@apiguard.dev',
    actor?: { userId?: string; email?: string; role?: string; ip?: string; userAgent?: string }
  ): Promise<AlertIncidentDto> {
    const resolved = await this.alertRepo.resolveIncident(incidentId, user);

    await this.auditRepo.create({
      actorUserId: actor?.userId,
      actorEmail: actor?.email,
      actorRole: actor?.role,
      action: 'RESOLVE_ALERT_INCIDENT',
      resourceType: 'ALERT_INCIDENT',
      resourceId: incidentId,
      details: { resolvedBy: user },
      ipAddress: actor?.ip,
      userAgent: actor?.userAgent,
    });

    return resolved;
  }
}
