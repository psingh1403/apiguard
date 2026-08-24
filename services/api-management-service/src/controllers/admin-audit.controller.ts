import { Controller, Get, Query, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse as SwaggerResponse, ApiBearerAuth, ApiSecurity } from '@nestjs/swagger';
import { AdminAuditService } from '../services/admin-audit.service';
import { createSuccessResponse } from '@apiguard/shared-utils';
import type { Request } from 'express';

@ApiTags('Administrative Audit Logs')
@ApiBearerAuth('bearer')
@ApiSecurity('api-key')
@Controller('api/v1/audit')
export class AdminAuditController {
  constructor(private readonly auditService: AdminAuditService) {}

  @Get()
  @ApiOperation({ summary: 'List administrative audit logs', description: 'Retrieve recorded audit events for route, rate limit, consumer, and settings mutations' })
  @SwaggerResponse({ status: 200, description: 'Paginated audit logs' })
  async getAuditLogs(
    @Query('action') action: string,
    @Query('resourceType') resourceType: string,
    @Query('actorUserId') actorUserId: string,
    @Query('page') page: string,
    @Query('limit') limit: string,
    @Req() req: Request
  ) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;

    const pageNum = page ? parseInt(page, 10) : 1;
    const limitNum = limit ? parseInt(limit, 10) : 50;

    const result = await this.auditService.getAuditLogs({
      action,
      resourceType,
      actorUserId,
      page: pageNum,
      limit: limitNum,
    });

    return createSuccessResponse(result.items, requestId, { total: result.total, page: pageNum, limit: limitNum }, correlationId);
  }
}
