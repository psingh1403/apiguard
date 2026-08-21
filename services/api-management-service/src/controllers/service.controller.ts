import { Controller, Get, Post, Patch, Delete, Param, Body, Query, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse as SwaggerResponse, ApiBearerAuth, ApiSecurity } from '@nestjs/swagger';
import { ServiceRegistryService } from '../services/service-registry.service';
import { ApiRepository } from '../repositories/api.repository';
import { createSuccessResponse } from '@apiguard/shared-utils';
import type { Request } from 'express';
import type { ServiceStatus } from '@apiguard/shared-types';

@ApiTags('Service Registry')
@ApiBearerAuth('bearer')
@ApiSecurity('api-key')
@Controller('api/v1/services')
export class ServiceController {
  constructor(
    private readonly serviceRegistry: ServiceRegistryService,
    private readonly apiRepo: ApiRepository
  ) {}

  @Get()
  @ApiOperation({ summary: 'List all registered backend services', description: 'Retrieve all services managed by APIGuard with optional status and environment filtering' })
  @SwaggerResponse({ status: 200, description: 'List of registered services' })
  async getServices(
    @Query('status') status: ServiceStatus,
    @Query('environment') environment: string,
    @Req() req: Request
  ) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const services = await this.serviceRegistry.getAllServices(status, environment);
    return createSuccessResponse(services, requestId, undefined, correlationId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get service details by ID', description: 'Retrieve metadata, endpoints, and status of a specific service' })
  @SwaggerResponse({ status: 200, description: 'Service details' })
  async getServiceById(@Param('id') id: string, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const service = await this.serviceRegistry.getServiceById(id);
    return createSuccessResponse(service, requestId, undefined, correlationId);
  }

  @Post()
  @ApiOperation({ summary: 'Register a new backend service', description: 'Register a service into APIGuard service registry' })
  @SwaggerResponse({ status: 201, description: 'Service registered successfully' })
  async createService(@Body() body: any, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const service = await this.serviceRegistry.createService(body);
    return createSuccessResponse(service, requestId, undefined, correlationId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update service definition', description: 'Modify configuration, URLs, or metadata of an existing service' })
  @SwaggerResponse({ status: 200, description: 'Service updated successfully' })
  async updateService(@Param('id') id: string, @Body() body: any, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const service = await this.serviceRegistry.updateService(id, body);
    return createSuccessResponse(service, requestId, undefined, correlationId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Deregister a service', description: 'Remove a service and its associated APIs from APIGuard' })
  @SwaggerResponse({ status: 200, description: 'Service deregistered successfully' })
  async deleteService(@Param('id') id: string, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    await this.serviceRegistry.deleteService(id);
    return createSuccessResponse({ success: true }, requestId, undefined, correlationId);
  }

  @Get(':id/health')
  @ApiOperation({ summary: 'Execute active health discovery for a service', description: 'Actively ping the service health check endpoint, record latency, and return status' })
  @SwaggerResponse({ status: 200, description: 'Service active health check result' })
  async checkServiceHealth(@Param('id') id: string, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const health = await this.serviceRegistry.checkServiceHealth(id);
    return createSuccessResponse(health, requestId, undefined, correlationId);
  }

  @Get(':id/apis')
  @ApiOperation({ summary: 'List all APIs provided by a service', description: 'Retrieve all API endpoints linked to this service' })
  @SwaggerResponse({ status: 200, description: 'List of APIs linked to service' })
  async getServiceApis(@Param('id') id: string, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const apis = await this.apiRepo.findAll({ serviceId: id });
    return createSuccessResponse(apis.items, requestId, undefined, correlationId);
  }
}
