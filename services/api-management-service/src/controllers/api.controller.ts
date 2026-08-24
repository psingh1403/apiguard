import { Controller, Get, Post, Patch, Delete, Param, Body, Query, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse as SwaggerResponse, ApiBearerAuth, ApiSecurity } from '@nestjs/swagger';
import { ApiRegistryService } from '../services/api-registry.service';
import { ApiVersionService } from '../services/api-version.service';
import { ServiceRegistryService } from '../services/service-registry.service';
import { SchemaDiffService } from '../services/schema-diff.service';
import { createSuccessResponse } from '@apiguard/shared-utils';
import type { Request } from 'express';
import type { ApiStatus, CompareSchemasDto } from '@apiguard/shared-types';

@ApiTags('API Registry')
@ApiBearerAuth('bearer')
@ApiSecurity('api-key')
@Controller('api/v1/apis')
export class ApiController {
  constructor(
    private readonly apiRegistry: ApiRegistryService,
    private readonly versionService: ApiVersionService,
    private readonly serviceRegistry: ServiceRegistryService,
    private readonly schemaDiffService: SchemaDiffService
  ) {}

  @Get()
  @ApiOperation({ summary: 'List and search managed APIs', description: 'Retrieve APIs with support for search, status filtering, service filtering, and pagination' })
  @SwaggerResponse({ status: 200, description: 'Paginated list of APIs' })
  async getApis(
    @Query('serviceId') serviceId: string,
    @Query('status') status: ApiStatus,
    @Query('version') version: string,
    @Query('search') search: string,
    @Query('limit') limit = '50',
    @Query('offset') offset = '0',
    @Req() req: Request
  ) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const result = await this.apiRegistry.getAllApis({
      serviceId,
      status,
      version,
      search,
      limit: parseInt(limit, 10),
      offset: parseInt(offset, 10),
    });
    return createSuccessResponse(result, requestId, undefined, correlationId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get API details by ID', description: 'Retrieve detailed API definition, upstream URL, policies, and configuration' })
  @SwaggerResponse({ status: 200, description: 'API definition details' })
  async getApiById(@Param('id') id: string, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const api = await this.apiRegistry.getApiById(id);
    return createSuccessResponse(api, requestId, undefined, correlationId);
  }

  @Post()
  @ApiOperation({ summary: 'Register a new API', description: 'Create and publish an API route and link it to a registered service' })
  @SwaggerResponse({ status: 201, description: 'API registered successfully' })
  async createApi(@Body() body: any, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const api = await this.apiRegistry.createApi(body);
    return createSuccessResponse(api, requestId, undefined, correlationId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update API definition', description: 'Modify route path, upstream URL, status, or security settings of an API' })
  @SwaggerResponse({ status: 200, description: 'API updated successfully' })
  async updateApi(@Param('id') id: string, @Body() body: any, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const api = await this.apiRegistry.updateApi(id, body);
    return createSuccessResponse(api, requestId, undefined, correlationId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete an API', description: 'Remove an API definition and its associated versions from the registry' })
  @SwaggerResponse({ status: 200, description: 'API deleted successfully' })
  async deleteApi(@Param('id') id: string, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    await this.apiRegistry.deleteApi(id);
    return createSuccessResponse({ success: true }, requestId, undefined, correlationId);
  }

  @Get(':id/openapi')
  @ApiOperation({ summary: 'Fetch live OpenAPI specification for an API', description: 'Retrieve the raw OpenAPI JSON specification from the upstream service' })
  @SwaggerResponse({ status: 200, description: 'OpenAPI specification document' })
  async getApiOpenApi(@Param('id') id: string, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const spec = await this.apiRegistry.getApiOpenApiSpec(id);
    return createSuccessResponse(spec, requestId, undefined, correlationId);
  }

  @Get(':id/health')
  @ApiOperation({ summary: 'Check health of the backend service backing this API', description: 'Query the backing service health status' })
  @SwaggerResponse({ status: 200, description: 'Health check result' })
  async getApiHealth(@Param('id') id: string, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const api = await this.apiRegistry.getApiById(id);
    const health = await this.serviceRegistry.checkServiceHealth(api.serviceId);
    return createSuccessResponse(health, requestId, undefined, correlationId);
  }

  @Get(':id/endpoints')
  @ApiOperation({ summary: 'Extract normalized endpoints from API schema', description: 'Parses OpenAPI spec and returns list of paths, methods, summaries, and parameters' })
  @SwaggerResponse({ status: 200, description: 'List of endpoints' })
  async getApiEndpoints(@Param('id') id: string, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const spec = await this.apiRegistry.getApiOpenApiSpec(id);
    const endpoints = this.schemaDiffService.extractEndpoints(spec);
    return createSuccessResponse(endpoints, requestId, undefined, correlationId);
  }

  @Post(':id/diff')
  @ApiOperation({ summary: 'Compare live API specification against a target candidate schema', description: 'Identifies breaking changes vs safe additions' })
  @SwaggerResponse({ status: 200, description: 'Schema diff result' })
  async diffApiSchema(
    @Param('id') id: string,
    @Body() body: { targetSchema: any },
    @Req() req: Request
  ) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const currentSpec = await this.apiRegistry.getApiOpenApiSpec(id);
    const diff = this.schemaDiffService.compareOpenApiSchemas(currentSpec, body.targetSchema);
    return createSuccessResponse(diff, requestId, undefined, correlationId);
  }

  @Post('diff-schemas')
  @ApiOperation({ summary: 'Compare two arbitrary OpenAPI specifications', description: 'Returns breaking vs non-breaking changes between source and target schemas' })
  @SwaggerResponse({ status: 200, description: 'Schema diff evaluation result' })
  async diffSchemas(@Body() body: CompareSchemasDto, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const diff = this.schemaDiffService.compareOpenApiSchemas(body.sourceSchema, body.targetSchema);
    return createSuccessResponse(diff, requestId, undefined, correlationId);
  }

  @Get(':id/versions')
  @ApiOperation({ summary: 'List all versions of an API', description: 'Retrieve lifecycle versions (v1, v2, etc.) for this API' })
  @SwaggerResponse({ status: 200, description: 'List of API versions' })
  async getApiVersions(@Param('id') id: string, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const versions = await this.versionService.getVersions(id);
    return createSuccessResponse(versions, requestId, undefined, correlationId);
  }
}
