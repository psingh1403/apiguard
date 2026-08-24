import { Controller, Get, Param, Query, Req, NotFoundException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse as SwaggerResponse, ApiBearerAuth, ApiSecurity } from '@nestjs/swagger';
import { LogsService } from '../services/logs.service';
import { createSuccessResponse } from '@apiguard/shared-utils';
import type { Request } from 'express';
import type { LogFilterParams } from '@apiguard/shared-types';

@ApiTags('Centralized Logs (Loki)')
@ApiBearerAuth('bearer')
@ApiSecurity('api-key')
@Controller('api/v1/logs')
export class LogsController {
  constructor(private readonly logsService: LogsService) {}

  @Get()
  @ApiOperation({ summary: 'Query centralized structured logs', description: 'Retrieve normalized logs from Loki filtered by service, level, status code, or search term' })
  @SwaggerResponse({ status: 200, description: 'Paginated logs response' })
  async getLogs(@Query() query: LogFilterParams, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const result = await this.logsService.getLogs(query);
    return createSuccessResponse(result.logs, requestId, { total: result.total, page: result.page, limit: result.limit }, correlationId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get specific log entry by Request ID or Log ID', description: 'Retrieve detailed request headers, duration, and error trace for a log entry' })
  @SwaggerResponse({ status: 200, description: 'Log entry details' })
  async getLogById(@Param('id') id: string, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const log = await this.logsService.getLogById(id);
    if (!log) throw new NotFoundException(`Log entry '${id}' not found`);
    return createSuccessResponse(log, requestId, undefined, correlationId);
  }
}
