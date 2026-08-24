import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import type {
  AlertRuleDto,
  AlertIncidentDto,
  CreateAlertRuleFormData,
  AlertSeverity,
  AlertStatus,
  AlertOperator,
} from '@apiguard/shared-types';

@Injectable()
export class AlertRepository {
  constructor(private readonly db: DatabaseService) {}

  async findAllRules(): Promise<AlertRuleDto[]> {
    const query = `
      SELECT 
        id,
        name,
        metric,
        operator,
        threshold,
        unit,
        evaluation_period as "evaluationPeriod",
        severity,
        service_id as "serviceId",
        notification_channels as "notificationChannels",
        enabled,
        created_at as "createdAt",
        updated_at as "updatedAt"
      FROM alert_rules
      ORDER BY created_at DESC
    `;

    const result = await this.db.query(query);
    return result.rows.map((r) => ({
      id: r.id,
      name: r.name,
      metric: r.metric,
      operator: r.operator as AlertOperator,
      threshold: Number(r.threshold),
      unit: r.unit || 'units',
      evaluationPeriod: r.evaluationPeriod,
      severity: r.severity as AlertSeverity,
      serviceId: r.serviceId || 'all',
      notificationChannels: r.notificationChannels || [],
      enabled: Boolean(r.enabled),
      createdAt: new Date(r.createdAt).toISOString(),
      updatedAt: new Date(r.updatedAt).toISOString(),
    }));
  }

  async createRule(dto: CreateAlertRuleFormData): Promise<AlertRuleDto> {
    const query = `
      INSERT INTO alert_rules (
        name, metric, operator, threshold, unit, evaluation_period, severity, service_id, notification_channels, enabled
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING 
        id,
        name,
        metric,
        operator,
        threshold,
        unit,
        evaluation_period as "evaluationPeriod",
        severity,
        service_id as "serviceId",
        notification_channels as "notificationChannels",
        enabled,
        created_at as "createdAt",
        updated_at as "updatedAt"
    `;

    const values = [
      dto.name,
      dto.metric,
      dto.operator,
      dto.threshold,
      dto.unit || 'units',
      dto.evaluationPeriod || '5m',
      dto.severity || 'MEDIUM',
      dto.serviceId || 'all',
      dto.notificationChannels || ['email'],
      dto.enabled !== undefined ? dto.enabled : true,
    ];

    const result = await this.db.query(query, values);
    const r = result.rows[0];
    return {
      id: r.id,
      name: r.name,
      metric: r.metric,
      operator: r.operator as AlertOperator,
      threshold: Number(r.threshold),
      unit: r.unit || 'units',
      evaluationPeriod: r.evaluationPeriod,
      severity: r.severity as AlertSeverity,
      serviceId: r.serviceId || 'all',
      notificationChannels: r.notificationChannels || [],
      enabled: Boolean(r.enabled),
      createdAt: new Date(r.createdAt).toISOString(),
      updatedAt: new Date(r.updatedAt).toISOString(),
    };
  }

  async findAllIncidents(): Promise<AlertIncidentDto[]> {
    const query = `
      SELECT 
        id,
        rule_id as "ruleId",
        title,
        message,
        severity,
        service,
        status,
        fired_at as "firedAt",
        acknowledged_at as "acknowledgedAt",
        acknowledged_by as "acknowledgedBy",
        resolved_at as "resolvedAt",
        metadata
      FROM alert_incidents
      ORDER BY fired_at DESC
      LIMIT 100
    `;

    const result = await this.db.query(query);
    return result.rows.map((r) => ({
      id: r.id,
      ruleId: r.ruleId,
      title: r.title,
      message: r.message,
      severity: r.severity as AlertSeverity,
      service: r.service || 'api-gateway',
      status: r.status as AlertStatus,
      firedAt: new Date(r.firedAt).toISOString(),
      acknowledgedAt: r.acknowledgedAt ? new Date(r.acknowledgedAt).toISOString() : null,
      acknowledgedBy: r.acknowledgedBy,
      resolvedAt: r.resolvedAt ? new Date(r.resolvedAt).toISOString() : null,
      metadata: r.metadata || {},
    }));
  }

  async createIncident(incident: {
    ruleId?: string;
    title: string;
    message: string;
    severity: string;
    service?: string;
    metadata?: Record<string, unknown>;
  }): Promise<AlertIncidentDto> {
    const query = `
      INSERT INTO alert_incidents (
        rule_id, title, message, severity, service, status, fired_at, metadata
      ) VALUES ($1, $2, $3, $4, $5, 'FIRING', CURRENT_TIMESTAMP, $6)
      RETURNING 
        id,
        rule_id as "ruleId",
        title,
        message,
        severity,
        service,
        status,
        fired_at as "firedAt",
        acknowledged_at as "acknowledgedAt",
        acknowledged_by as "acknowledgedBy",
        resolved_at as "resolvedAt",
        metadata
    `;

    const values = [
      incident.ruleId || null,
      incident.title,
      incident.message,
      incident.severity,
      incident.service || 'api-gateway',
      JSON.stringify(incident.metadata || {}),
    ];

    const result = await this.db.query(query, values);
    const r = result.rows[0];
    return {
      id: r.id,
      ruleId: r.ruleId,
      title: r.title,
      message: r.message,
      severity: r.severity as AlertSeverity,
      service: r.service,
      status: r.status as AlertStatus,
      firedAt: new Date(r.firedAt).toISOString(),
      acknowledgedAt: r.acknowledgedAt ? new Date(r.acknowledgedAt).toISOString() : null,
      acknowledgedBy: r.acknowledgedBy,
      resolvedAt: r.resolvedAt ? new Date(r.resolvedAt).toISOString() : null,
      metadata: r.metadata || {},
    };
  }

  async acknowledgeIncident(id: string, user: string): Promise<AlertIncidentDto> {
    const query = `
      UPDATE alert_incidents
      SET status = 'ACKNOWLEDGED', acknowledged_at = CURRENT_TIMESTAMP, acknowledged_by = $2
      WHERE id = $1
      RETURNING 
        id,
        rule_id as "ruleId",
        title,
        message,
        severity,
        service,
        status,
        fired_at as "firedAt",
        acknowledged_at as "acknowledgedAt",
        acknowledged_by as "acknowledgedBy",
        resolved_at as "resolvedAt",
        metadata
    `;

    const result = await this.db.query(query, [id, user]);
    if (result.rows.length === 0) throw new Error('Incident not found');
    const r = result.rows[0];
    return {
      id: r.id,
      ruleId: r.ruleId,
      title: r.title,
      message: r.message,
      severity: r.severity as AlertSeverity,
      service: r.service,
      status: r.status as AlertStatus,
      firedAt: new Date(r.firedAt).toISOString(),
      acknowledgedAt: r.acknowledgedAt ? new Date(r.acknowledgedAt).toISOString() : null,
      acknowledgedBy: r.acknowledgedBy,
      resolvedAt: r.resolvedAt ? new Date(r.resolvedAt).toISOString() : null,
      metadata: r.metadata || {},
    };
  }

  async resolveIncident(id: string, user: string): Promise<AlertIncidentDto> {
    const query = `
      UPDATE alert_incidents
      SET status = 'RESOLVED', resolved_at = CURRENT_TIMESTAMP, acknowledged_by = COALESCE(acknowledged_by, $2)
      WHERE id = $1
      RETURNING 
        id,
        rule_id as "ruleId",
        title,
        message,
        severity,
        service,
        status,
        fired_at as "firedAt",
        acknowledged_at as "acknowledgedAt",
        acknowledged_by as "acknowledgedBy",
        resolved_at as "resolvedAt",
        metadata
    `;

    const result = await this.db.query(query, [id, user]);
    if (result.rows.length === 0) throw new Error('Incident not found');
    const r = result.rows[0];
    return {
      id: r.id,
      ruleId: r.ruleId,
      title: r.title,
      message: r.message,
      severity: r.severity as AlertSeverity,
      service: r.service,
      status: r.status as AlertStatus,
      firedAt: new Date(r.firedAt).toISOString(),
      acknowledgedAt: r.acknowledgedAt ? new Date(r.acknowledgedAt).toISOString() : null,
      acknowledgedBy: r.acknowledgedBy,
      resolvedAt: r.resolvedAt ? new Date(r.resolvedAt).toISOString() : null,
      metadata: r.metadata || {},
    };
  }
}
