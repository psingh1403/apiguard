import { Controller, Get, Post, Delete, Param, Body, Query, Req, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse as SwaggerResponse, ApiBearerAuth, ApiSecurity } from '@nestjs/swagger';
import { ApiKeyService } from '../services/api-key.service';
import { createSuccessResponse } from '@apiguard/shared-utils';
import type { Request } from 'express';
import type { ApiKeyStatus } from '@apiguard/shared-types';

@ApiTags('API Key Management')
@ApiBearerAuth('bearer')
@ApiSecurity('api-key')
@Controller('api/v1/api-keys')
export class ApiKeyController {
  constructor(private readonly apiKeyService: ApiKeyService) {}

  @Get()
  @ApiOperation({ summary: 'List all API keys', description: 'Retrieve API keys (metadata and masked prefix only, raw secret is never returned)' })
  @SwaggerResponse({ status: 200, description: 'List of API keys' })
  async getApiKeys(
    @Query('userId') userId: string,
    @Query('status') status: ApiKeyStatus,
    @Req() req: Request
  ) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const keys = await this.apiKeyService.getAllApiKeys(userId, status);
    return createSuccessResponse(keys, requestId, undefined, correlationId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get API key by ID', description: 'Retrieve metadata and status of a specific API key' })
  @SwaggerResponse({ status: 200, description: 'API key metadata' })
  async getApiKeyById(@Param('id') id: string, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const key = await this.apiKeyService.getApiKeyById(id);
    return createSuccessResponse(key, requestId, undefined, correlationId);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new API key', description: 'Generate a new cryptographically secure API key. The full raw secret is returned ONCE in the response.' })
  @SwaggerResponse({ status: 201, description: 'API key created (raw secret returned once)' })
  async createApiKey(@Body() body: any, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const authUserId = req.headers['x-user-id'] as string;
    const key = await this.apiKeyService.createApiKey({
      name: body.name,
      userId: body.userId || authUserId,
      scopes: body.scopes,
      expiresInDays: body.expiresInDays,
    });
    return createSuccessResponse(key, requestId, undefined, correlationId);
  }

  @Post(':id/revoke')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Revoke an API key', description: 'Immediately invalidate an API key so it can no longer authenticate' })
  @SwaggerResponse({ status: 200, description: 'API key revoked' })
  async revokeApiKey(@Param('id') id: string, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const revoked = await this.apiKeyService.revokeApiKey(id);
    return createSuccessResponse(revoked, requestId, undefined, correlationId);
  }

  @Post(':id/rotate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rotate an API key', description: 'Generate a new secret for an existing key definition. Returns the new raw key secret ONCE.' })
  @SwaggerResponse({ status: 200, description: 'API key rotated with new raw secret' })
  async rotateApiKey(@Param('id') id: string, @Body() body: any, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const rotated = await this.apiKeyService.rotateApiKey(id, body);
    return createSuccessResponse(rotated, requestId, undefined, correlationId);
  }

  @Post('validate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Validate API key (Internal/Gateway endpoint)', description: 'Validate incoming raw API key secret against SHA-256 hash in database' })
  @SwaggerResponse({ status: 200, description: 'API key validation result' })
  async validateApiKey(
    @Body() body: { rawKey: string; requiredScope?: string },
    @Req() req: Request
  ) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const result = await this.apiKeyService.validateApiKey(body.rawKey, body.requiredScope);
    return createSuccessResponse(result, requestId, undefined, correlationId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete an API key', description: 'Permanently remove an API key record' })
  @SwaggerResponse({ status: 200, description: 'API key deleted' })
  async deleteApiKey(@Param('id') id: string, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    await this.apiKeyService.deleteApiKey(id);
    return createSuccessResponse({ success: true }, requestId, undefined, correlationId);
  }
}
