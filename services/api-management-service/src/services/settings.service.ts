import { Injectable } from '@nestjs/common';
import { SettingsRepository } from '../repositories/settings.repository';
import { AuditRepository } from '../repositories/audit.repository';
import { createLogger, StructuredLogger } from '@apiguard/shared-logger';
import type {
  PlatformSettingsDto,
  GeneralSettingsDto,
  GatewaySettingsDto,
  AuthSettingsDto,
  RateLimitSettingsDto,
  LoggingTracingSettingsDto,
  CorsSettingsDto,
  NotificationSettingsDto,
} from '@apiguard/shared-types';

@Injectable()
export class SettingsService {
  private logger: StructuredLogger;

  constructor(
    private readonly settingsRepo: SettingsRepository,
    private readonly auditRepo: AuditRepository
  ) {
    this.logger = createLogger('settings-service');
  }

  async getAllSettings(): Promise<PlatformSettingsDto> {
    const raw = await this.settingsRepo.getAllSettings();

    return {
      general: raw.general || {
        instanceName: 'APIGuard Production Cluster',
        environment: 'development',
        clusterRegion: 'us-east-1',
        adminEmail: 'admin@apiguard.dev',
        maintenanceMode: false,
      },
      gateway: raw.gateway || {
        port: 3000,
        host: '0.0.0.0',
        defaultTimeoutMs: 5000,
        maxRetries: 2,
        enableHttp2: true,
        enableGzip: true,
        enableWebSockets: true,
      },
      auth: raw.auth || {
        jwtExpiration: '1d',
        jwtRefreshExpiration: '7d',
        apiKeyHeaderName: 'X-API-Key',
        allowAnonymousAccess: true,
        enforce2FAForAdmins: false,
      },
      rateLimit: raw.rateLimit || {
        globalLimitPerMin: 1000,
        burstMultiplier: 1.5,
        blockDurationSeconds: 60,
        failOpenOnRedisError: true,
      },
      logging: raw.logging || {
        logLevel: 'info',
        enableLokiStream: true,
        enableTraceContext: true,
        sampleRatePercent: 100,
      },
      cors: raw.cors || {
        allowedOrigins: ['*'],
        allowedMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization', 'X-API-Key', 'X-Request-Id', 'X-Correlation-Id'],
        maxAgeSeconds: 86400,
      },
      notification: raw.notification || {
        emailAlertsEnabled: true,
        slackWebhookUrl: 'https://hooks.slack.com/services/mock',
        pagerDutyApiKey: '',
        incidentAutoResolveMinutes: 60,
      },
    };
  }

  async updateSection<T extends Record<string, any>>(
    section: keyof PlatformSettingsDto,
    data: Partial<T>,
    actor?: { userId?: string; email?: string; role?: string; ip?: string; userAgent?: string }
  ): Promise<T> {
    const current = (await this.settingsRepo.getSetting(section)) || {};
    const updated = { ...current, ...data };
    await this.settingsRepo.setSetting(section, updated);

    await this.auditRepo.create({
      actorUserId: actor?.userId,
      actorEmail: actor?.email,
      actorRole: actor?.role,
      action: `UPDATE_SETTINGS_${section.toUpperCase()}`,
      resourceType: 'SETTINGS',
      resourceId: section,
      details: { updatedKeys: Object.keys(data) },
      ipAddress: actor?.ip,
      userAgent: actor?.userAgent,
    });

    this.logger.info(`Updated platform settings section: ${section}`);
    return updated as T;
  }
}
