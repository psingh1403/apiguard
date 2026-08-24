import { Controller, Get, Post, Patch, Delete, Param, Body, Query, Req, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse as SwaggerResponse, ApiBearerAuth, ApiSecurity } from '@nestjs/swagger';
import { RateLimitPolicyService } from '../services/rate-limit-policy.service';
import { createSuccessResponse } from '@apiguard/shared-utils';
import type { Request } from 'express';
import type { CreateRateLimitPolicyDto, UpdateRateLimitPolicyDto } from '@apiguard/shared-types';

@ApiTags('Rate Limit Policy Management')
@ApiBearerAuth('bearer')
@ApiSecurity('api-key')
@Controller('api/v1/rate-limits')
export class RateLimitController {
  constructor(private readonly rateLimitService: RateLimitPolicyService) {}

  @Get()
  @ApiOperation({ summary: 'List all rate limit policies', description: 'Retrieve rate limit tier policies with optional scope and enabled filters' })
  @SwaggerResponse({ status: 200, description: 'Paginated list of rate limit policies' })
  async getPolicies(
    @Query('search') search: string,
    @Query('scope') scope: string,
    @Query('enabled') enabled: string,
    @Query('page') page: string,
    @Query('limit') limit: string,
    @Req() req: Request
  ) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;

    const isEnabled = enabled !== undefined ? enabled === 'true' : undefined;
    const pageNum = page ? parseInt(page, 10) : 1;
    const limitNum = limit ? parseInt(limit, 10) : 50;

    const result = await this.rateLimitService.getAllPolicies({
      search,
      scope,
      enabled: isEnabled,
      page: pageNum,
      limit: limitNum,
    });

    return createSuccessResponse(result.items, requestId, { total: result.total, page: pageNum, limit: limitNum }, correlationId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get rate limit policy details by ID', description: 'Retrieve details and limits of a specific rate limit policy' })
  @SwaggerResponse({ status: 200, description: 'Rate limit policy details' })
  async getPolicyById(@Param('id') id: string, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const policy = await this.rateLimitService.getPolicyById(id);
    return createSuccessResponse(policy, requestId, undefined, correlationId);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new rate limit policy', description: 'Define a new rate limit tier for routes, IP addresses, or consumers' })
  @SwaggerResponse({ status: 201, description: 'Rate limit policy created successfully' })
  async createPolicy(@Body() body: CreateRateLimitPolicyDto, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const actor = {
      userId: req.headers['x-user-id'] as string,
      email: req.headers['x-user-email'] as string,
      role: req.headers['x-user-roles'] as string,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    };

    const policy = await this.rateLimitService.createPolicy(body, actor);
    return createSuccessResponse(policy, requestId, undefined, correlationId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a rate limit policy', description: 'Modify thresholds, sliding window duration, burst allowance, or error responses' })
  @SwaggerResponse({ status: 200, description: 'Rate limit policy updated successfully' })
  async updatePolicy(@Param('id') id: string, @Body() body: UpdateRateLimitPolicyDto, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const actor = {
      userId: req.headers['x-user-id'] as string,
      email: req.headers['x-user-email'] as string,
      role: req.headers['x-user-roles'] as string,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    };

    const policy = await this.rateLimitService.updatePolicy(id, body, actor);
    return createSuccessResponse(policy, requestId, undefined, correlationId);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Toggle rate limit policy status (enable/disable)', description: 'Immediately activate or deactivate policy enforcement' })
  @SwaggerResponse({ status: 200, description: 'Rate limit policy status toggled' })
  async toggleStatus(
    @Param('id') id: string,
    @Body() body: { enabled: boolean },
    @Req() req: Request
  ) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const actor = {
      userId: req.headers['x-user-id'] as string,
      email: req.headers['x-user-email'] as string,
      role: req.headers['x-user-roles'] as string,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    };

    const policy = await this.rateLimitService.togglePolicyStatus(id, body.enabled, actor);
    return createSuccessResponse(policy, requestId, undefined, correlationId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a rate limit policy', description: 'Permanently remove a rate limit policy from APIGuard' })
  @SwaggerResponse({ status: 200, description: 'Rate limit policy deleted successfully' })
  async deletePolicy(@Param('id') id: string, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const actor = {
      userId: req.headers['x-user-id'] as string,
      email: req.headers['x-user-email'] as string,
      role: req.headers['x-user-roles'] as string,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    };

    await this.rateLimitService.deletePolicy(id, actor);
    return createSuccessResponse({ success: true, message: 'Rate limit policy deleted' }, requestId, undefined, correlationId);
  }
}
