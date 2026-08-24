import { Controller, Get, Post, Patch, Param, Body, Req, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse as SwaggerResponse, ApiBearerAuth, ApiSecurity } from '@nestjs/swagger';
import { AlertService } from '../services/alert.service';
import { createSuccessResponse } from '@apiguard/shared-utils';
import type { Request } from 'express';
import type { CreateAlertRuleFormData } from '@apiguard/shared-types';

@ApiTags('System Alerts & Incident Triage')
@ApiBearerAuth('bearer')
@ApiSecurity('api-key')
@Controller('api/v1/alerts')
export class AlertController {
  constructor(private readonly alertService: AlertService) {}

  @Get()
  @ApiOperation({ summary: 'Get all alert rules and recent incidents', description: 'Retrieve active monitoring alert thresholds and incident logs' })
  @SwaggerResponse({ status: 200, description: 'Alert rules and incidents' })
  async getAlerts(@Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const alerts = await this.alertService.getAlerts();
    return createSuccessResponse(alerts, requestId, undefined, correlationId);
  }

  @Post('rules')
  @ApiOperation({ summary: 'Create a new alert rule', description: 'Configure a metric condition threshold to trigger alert incidents' })
  @SwaggerResponse({ status: 201, description: 'Alert rule created' })
  async createRule(@Body() body: CreateAlertRuleFormData, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const actor = {
      userId: req.headers['x-user-id'] as string,
      email: req.headers['x-user-email'] as string,
      role: req.headers['x-user-roles'] as string,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    };

    const rule = await this.alertService.createRule(body, actor);
    return createSuccessResponse(rule, requestId, undefined, correlationId);
  }

  @Patch('incidents/:id/ack')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Acknowledge an alert incident', description: 'Mark an incident as acknowledged by an operator' })
  @SwaggerResponse({ status: 200, description: 'Incident acknowledged' })
  async acknowledgeIncident(
    @Param('id') id: string,
    @Body() body: { user?: string },
    @Req() req: Request
  ) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const userEmail = (req.headers['x-user-email'] as string) || body.user || 'admin@apiguard.dev';
    const actor = {
      userId: req.headers['x-user-id'] as string,
      email: userEmail,
      role: req.headers['x-user-roles'] as string,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    };

    const incident = await this.alertService.acknowledgeIncident(id, userEmail, actor);
    return createSuccessResponse(incident, requestId, undefined, correlationId);
  }

  @Patch('incidents/:id/resolve')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Resolve an alert incident', description: 'Mark an active incident as resolved' })
  @SwaggerResponse({ status: 200, description: 'Incident resolved' })
  async resolveIncident(
    @Param('id') id: string,
    @Body() body: { user?: string },
    @Req() req: Request
  ) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const userEmail = (req.headers['x-user-email'] as string) || body.user || 'admin@apiguard.dev';
    const actor = {
      userId: req.headers['x-user-id'] as string,
      email: userEmail,
      role: req.headers['x-user-roles'] as string,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    };

    const incident = await this.alertService.resolveIncident(id, userEmail, actor);
    return createSuccessResponse(incident, requestId, undefined, correlationId);
  }
}
