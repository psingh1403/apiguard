import { Controller, Get, Post, Patch, Delete, Param, Body, Query, Req, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse as SwaggerResponse, ApiBearerAuth, ApiSecurity } from '@nestjs/swagger';
import { ConsumerService } from '../services/consumer.service';
import { createSuccessResponse } from '@apiguard/shared-utils';
import type { Request } from 'express';
import type { CreateConsumerDto, UpdateConsumerDto } from '@apiguard/shared-types';

@ApiTags('Consumer & Tenant Management')
@ApiBearerAuth('bearer')
@ApiSecurity('api-key')
@Controller('api/v1/consumers')
export class ConsumerController {
  constructor(private readonly consumerService: ConsumerService) {}

  @Get()
  @ApiOperation({ summary: 'List all API consumers', description: 'Retrieve all registered API consumer entities, tiers, and masked API keys' })
  @SwaggerResponse({ status: 200, description: 'Paginated list of consumers' })
  async getConsumers(
    @Query('search') search: string,
    @Query('tier') tier: string,
    @Query('status') status: string,
    @Query('page') page: string,
    @Query('limit') limit: string,
    @Req() req: Request
  ) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;

    const pageNum = page ? parseInt(page, 10) : 1;
    const limitNum = limit ? parseInt(limit, 10) : 50;

    const result = await this.consumerService.getAllConsumers({
      search,
      tier,
      status,
      page: pageNum,
      limit: limitNum,
    });

    return createSuccessResponse(result.items, requestId, { total: result.total, page: pageNum, limit: limitNum }, correlationId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get consumer details by ID', description: 'Retrieve full consumer details, assigned tier, and linked API key metadata' })
  @SwaggerResponse({ status: 200, description: 'Consumer details' })
  async getConsumerById(@Param('id') id: string, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const consumer = await this.consumerService.getConsumerById(id);
    return createSuccessResponse(consumer, requestId, undefined, correlationId);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new consumer', description: 'Provision a new API consumer account and automatically generate an initial API key (returned ONCE)' })
  @SwaggerResponse({ status: 201, description: 'Consumer created with generated API key' })
  async createConsumer(@Body() body: CreateConsumerDto, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const actor = {
      userId: req.headers['x-user-id'] as string,
      email: req.headers['x-user-email'] as string,
      role: req.headers['x-user-roles'] as string,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    };

    const result = await this.consumerService.createConsumer(body, actor);
    return createSuccessResponse(result, requestId, undefined, correlationId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update consumer details', description: 'Modify consumer tier, assigned rate limit policy, name, or description' })
  @SwaggerResponse({ status: 200, description: 'Consumer updated' })
  async updateConsumer(@Param('id') id: string, @Body() body: UpdateConsumerDto, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const actor = {
      userId: req.headers['x-user-id'] as string,
      email: req.headers['x-user-email'] as string,
      role: req.headers['x-user-roles'] as string,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    };

    const updated = await this.consumerService.updateConsumer(id, body, actor);
    return createSuccessResponse(updated, requestId, undefined, correlationId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a consumer', description: 'Remove a consumer and revoke all associated API keys' })
  @SwaggerResponse({ status: 200, description: 'Consumer deleted' })
  async deleteConsumer(@Param('id') id: string, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const actor = {
      userId: req.headers['x-user-id'] as string,
      email: req.headers['x-user-email'] as string,
      role: req.headers['x-user-roles'] as string,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    };

    await this.consumerService.deleteConsumer(id, actor);
    return createSuccessResponse({ success: true, message: 'Consumer deleted' }, requestId, undefined, correlationId);
  }

  @Post(':id/api-keys')
  @ApiOperation({ summary: 'Create an additional API key for consumer', description: 'Generate a new API key for an existing consumer. Returns raw secret ONCE.' })
  @SwaggerResponse({ status: 201, description: 'API key created for consumer' })
  async createConsumerKey(
    @Param('id') id: string,
    @Body() body: { name: string; scopes?: string[]; expiresInDays?: number },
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

    const key = await this.consumerService.createConsumerKey(id, body, actor);
    return createSuccessResponse(key, requestId, undefined, correlationId);
  }

  @Post(':id/api-keys/:keyId/rotate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rotate a consumer API key', description: 'Generate a new cryptographic secret for the existing key ID. Returns new raw secret ONCE.' })
  @SwaggerResponse({ status: 200, description: 'API key rotated' })
  async rotateConsumerKey(
    @Param('id') id: string,
    @Param('keyId') keyId: string,
    @Body() body: { expiresInDays?: number },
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

    const rotated = await this.consumerService.rotateConsumerKey(id, keyId, body, actor);
    return createSuccessResponse(rotated, requestId, undefined, correlationId);
  }

  @Post(':id/api-keys/:keyId/revoke')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Revoke a consumer API key', description: 'Immediately invalidate an API key' })
  @SwaggerResponse({ status: 200, description: 'API key revoked' })
  async revokeConsumerKey(
    @Param('id') id: string,
    @Param('keyId') keyId: string,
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

    const revoked = await this.consumerService.revokeConsumerKey(id, keyId, actor);
    return createSuccessResponse(revoked, requestId, undefined, correlationId);
  }
}
