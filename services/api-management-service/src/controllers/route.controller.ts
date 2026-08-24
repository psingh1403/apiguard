import { Controller, Get, Post, Patch, Delete, Param, Body, Query, Req, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse as SwaggerResponse, ApiBearerAuth, ApiSecurity } from '@nestjs/swagger';
import { RouteService } from '../services/route.service';
import { createSuccessResponse } from '@apiguard/shared-utils';
import type { Request } from 'express';
import type { CreateRouteDto, UpdateRouteDto } from '@apiguard/shared-types';

@ApiTags('Ingress Routes Management')
@ApiBearerAuth('bearer')
@ApiSecurity('api-key')
@Controller('api/v1/routes')
export class RouteController {
  constructor(private readonly routeService: RouteService) {}

  @Get()
  @ApiOperation({ summary: 'List all ingress API routes', description: 'Retrieve paginated routes with optional filtering by method, service, or search term' })
  @SwaggerResponse({ status: 200, description: 'Paginated list of routes' })
  async getRoutes(
    @Query('search') search: string,
    @Query('method') method: string,
    @Query('serviceId') serviceId: string,
    @Query('authType') authType: string,
    @Query('enabled') enabled: string,
    @Query('page') page: string,
    @Query('limit') limit: string,
    @Req() req: Request
  ) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;

    const isEnabled = enabled !== undefined && enabled !== '' ? enabled === 'true' : undefined;
    const pageNum = page ? parseInt(page, 10) : 1;
    const limitNum = limit ? parseInt(limit, 10) : 50;

    const result = await this.routeService.getAllRoutes({
      search,
      method,
      serviceId,
      authType,
      enabled: isEnabled,
      page: pageNum,
      limit: limitNum,
    });

    return createSuccessResponse(result.items, requestId, { total: result.total, page: pageNum, limit: limitNum }, correlationId);
  }

  @Get('active')
  @ApiOperation({ summary: 'List active routes (Gateway dynamic synchronization)', description: 'Internal or gateway endpoint to retrieve all enabled routes for in-memory routing table' })
  @SwaggerResponse({ status: 200, description: 'List of active routes' })
  async getActiveRoutes(@Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const routes = await this.routeService.getActiveRoutes();
    return createSuccessResponse(routes, requestId, undefined, correlationId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get route details by ID', description: 'Retrieve complete configuration and plugins for an ingress route' })
  @SwaggerResponse({ status: 200, description: 'Route details' })
  async getRouteById(@Param('id') id: string, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const route = await this.routeService.getRouteById(id);
    return createSuccessResponse(route, requestId, undefined, correlationId);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new ingress API route', description: 'Define a new path on the API Gateway and forward it to upstream microservice' })
  @SwaggerResponse({ status: 201, description: 'Route created successfully' })
  async createRoute(@Body() body: CreateRouteDto, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const actor = {
      userId: req.headers['x-user-id'] as string,
      email: req.headers['x-user-email'] as string,
      role: req.headers['x-user-roles'] as string,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    };

    const route = await this.routeService.createRoute(body, actor);
    return createSuccessResponse(route, requestId, undefined, correlationId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an ingress API route', description: 'Modify route configuration, upstream URL, policies, or plugins' })
  @SwaggerResponse({ status: 200, description: 'Route updated successfully' })
  async updateRoute(@Param('id') id: string, @Body() body: UpdateRouteDto, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const actor = {
      userId: req.headers['x-user-id'] as string,
      email: req.headers['x-user-email'] as string,
      role: req.headers['x-user-roles'] as string,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    };

    const route = await this.routeService.updateRoute(id, body, actor);
    return createSuccessResponse(route, requestId, undefined, correlationId);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Toggle route status (enable/disable)', description: 'Immediately enable or disable traffic forwarding on this route' })
  @SwaggerResponse({ status: 200, description: 'Route status toggled' })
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

    const route = await this.routeService.toggleRouteStatus(id, body.enabled, actor);
    return createSuccessResponse(route, requestId, undefined, correlationId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete an ingress route', description: 'Permanently remove a route and invalidate it on the API Gateway' })
  @SwaggerResponse({ status: 200, description: 'Route deleted successfully' })
  async deleteRoute(@Param('id') id: string, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const actor = {
      userId: req.headers['x-user-id'] as string,
      email: req.headers['x-user-email'] as string,
      role: req.headers['x-user-roles'] as string,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    };

    await this.routeService.deleteRoute(id, actor);
    return createSuccessResponse({ success: true, message: 'Route deleted successfully' }, requestId, undefined, correlationId);
  }
}
