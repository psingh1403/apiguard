import { Controller, Get, Patch, Body, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse as SwaggerResponse, ApiBearerAuth, ApiSecurity } from '@nestjs/swagger';
import { SettingsService } from '../services/settings.service';
import { createSuccessResponse } from '@apiguard/shared-utils';
import type { Request } from 'express';
import type {
  GeneralSettingsDto,
  GatewaySettingsDto,
  AuthSettingsDto,
  RateLimitSettingsDto,
  LoggingTracingSettingsDto,
  CorsSettingsDto,
  NotificationSettingsDto,
} from '@apiguard/shared-types';

@ApiTags('Platform Configuration & Settings')
@ApiBearerAuth('bearer')
@ApiSecurity('api-key')
@Controller('api/v1/settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get()
  @ApiOperation({ summary: 'Get all platform settings', description: 'Retrieve configuration for General, Gateway, Auth, Rate Limits, Logging, CORS, and Notifications' })
  @SwaggerResponse({ status: 200, description: 'Complete platform settings' })
  async getAllSettings(@Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const settings = await this.settingsService.getAllSettings();
    return createSuccessResponse(settings, requestId, undefined, correlationId);
  }

  @Patch('general')
  @ApiOperation({ summary: 'Update general settings', description: 'Modify instance name, region, environment, or maintenance mode' })
  async updateGeneral(@Body() body: Partial<GeneralSettingsDto>, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const actor = {
      userId: req.headers['x-user-id'] as string,
      email: req.headers['x-user-email'] as string,
      role: req.headers['x-user-roles'] as string,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    };

    const res = await this.settingsService.updateSection('general', body, actor);
    return createSuccessResponse(res, requestId, undefined, correlationId);
  }

  @Patch('gateway')
  @ApiOperation({ summary: 'Update gateway settings', description: 'Modify gateway timeouts, retry rules, or HTTP/2 protocols' })
  async updateGateway(@Body() body: Partial<GatewaySettingsDto>, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const actor = {
      userId: req.headers['x-user-id'] as string,
      email: req.headers['x-user-email'] as string,
      role: req.headers['x-user-roles'] as string,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    };

    const res = await this.settingsService.updateSection('gateway', body, actor);
    return createSuccessResponse(res, requestId, undefined, correlationId);
  }

  @Patch('auth')
  @ApiOperation({ summary: 'Update auth settings', description: 'Modify JWT expirations or 2FA requirements' })
  async updateAuth(@Body() body: Partial<AuthSettingsDto>, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const actor = {
      userId: req.headers['x-user-id'] as string,
      email: req.headers['x-user-email'] as string,
      role: req.headers['x-user-roles'] as string,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    };

    const res = await this.settingsService.updateSection('auth', body, actor);
    return createSuccessResponse(res, requestId, undefined, correlationId);
  }

  @Patch('rate-limit')
  @ApiOperation({ summary: 'Update platform global rate limit settings', description: 'Modify fallback rules or global request limits' })
  async updateRateLimit(@Body() body: Partial<RateLimitSettingsDto>, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const actor = {
      userId: req.headers['x-user-id'] as string,
      email: req.headers['x-user-email'] as string,
      role: req.headers['x-user-roles'] as string,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    };

    const res = await this.settingsService.updateSection('rateLimit', body, actor);
    return createSuccessResponse(res, requestId, undefined, correlationId);
  }

  @Patch('logging')
  @ApiOperation({ summary: 'Update logging and tracing settings', description: 'Configure Loki stream and sampling rate' })
  async updateLogging(@Body() body: Partial<LoggingTracingSettingsDto>, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const actor = {
      userId: req.headers['x-user-id'] as string,
      email: req.headers['x-user-email'] as string,
      role: req.headers['x-user-roles'] as string,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    };

    const res = await this.settingsService.updateSection('logging', body, actor);
    return createSuccessResponse(res, requestId, undefined, correlationId);
  }

  @Patch('cors')
  @ApiOperation({ summary: 'Update global CORS settings', description: 'Configure allowed origins, headers, and max-age' })
  async updateCors(@Body() body: Partial<CorsSettingsDto>, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const actor = {
      userId: req.headers['x-user-id'] as string,
      email: req.headers['x-user-email'] as string,
      role: req.headers['x-user-roles'] as string,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    };

    const res = await this.settingsService.updateSection('cors', body, actor);
    return createSuccessResponse(res, requestId, undefined, correlationId);
  }

  @Patch('notifications')
  @ApiOperation({ summary: 'Update notification channels', description: 'Configure Slack, PagerDuty, or email alerting webhooks' })
  async updateNotifications(@Body() body: Partial<NotificationSettingsDto>, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const actor = {
      userId: req.headers['x-user-id'] as string,
      email: req.headers['x-user-email'] as string,
      role: req.headers['x-user-roles'] as string,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    };

    const res = await this.settingsService.updateSection('notification', body, actor);
    return createSuccessResponse(res, requestId, undefined, correlationId);
  }
}
