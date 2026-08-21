import { Controller, Get, Post, Patch, Delete, Param, Body, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse as SwaggerResponse, ApiBearerAuth, ApiSecurity } from '@nestjs/swagger';
import { ApiVersionService } from '../services/api-version.service';
import { createSuccessResponse } from '@apiguard/shared-utils';
import type { Request } from 'express';

@ApiTags('API Versions')
@ApiBearerAuth('bearer')
@ApiSecurity('api-key')
@Controller('api/v1/apis/:apiId/versions')
export class ApiVersionController {
  constructor(private readonly versionService: ApiVersionService) {}

  @Get()
  @ApiOperation({ summary: 'List all versions for an API', description: 'Retrieve version history and status for a given API' })
  @SwaggerResponse({ status: 200, description: 'List of API versions' })
  async getVersions(@Param('apiId') apiId: string, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const versions = await this.versionService.getVersions(apiId);
    return createSuccessResponse(versions, requestId, undefined, correlationId);
  }

  @Get(':version')
  @ApiOperation({ summary: 'Get specific version details', description: 'Retrieve status, release date, and sunset date of a specific API version' })
  @SwaggerResponse({ status: 200, description: 'API version details' })
  async getVersion(
    @Param('apiId') apiId: string,
    @Param('version') version: string,
    @Req() req: Request
  ) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const ver = await this.versionService.getVersion(apiId, version);
    return createSuccessResponse(ver, requestId, undefined, correlationId);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new API version', description: 'Add a new version (e.g. v2) to an existing API definition' })
  @SwaggerResponse({ status: 201, description: 'API version created' })
  async createVersion(
    @Param('apiId') apiId: string,
    @Body() body: any,
    @Req() req: Request
  ) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const ver = await this.versionService.createVersion(apiId, body);
    return createSuccessResponse(ver, requestId, undefined, correlationId);
  }

  @Patch(':version')
  @ApiOperation({ summary: 'Update API version lifecycle status', description: 'Transition status (DRAFT -> ACTIVE -> DEPRECATED -> SUNSET) or set sunset date' })
  @SwaggerResponse({ status: 200, description: 'API version updated' })
  async updateVersion(
    @Param('apiId') apiId: string,
    @Param('version') version: string,
    @Body() body: any,
    @Req() req: Request
  ) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const ver = await this.versionService.updateVersion(apiId, version, body);
    return createSuccessResponse(ver, requestId, undefined, correlationId);
  }

  @Delete(':version')
  @ApiOperation({ summary: 'Delete an API version', description: 'Remove an API version record from the database' })
  @SwaggerResponse({ status: 200, description: 'API version deleted' })
  async deleteVersion(
    @Param('apiId') apiId: string,
    @Param('version') version: string,
    @Req() req: Request
  ) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    await this.versionService.deleteVersion(apiId, version);
    return createSuccessResponse({ success: true }, requestId, undefined, correlationId);
  }
}
