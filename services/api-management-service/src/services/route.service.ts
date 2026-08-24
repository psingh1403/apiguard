import { Injectable, BadRequestException, NotFoundException, ConflictException } from '@nestjs/common';
import { RouteRepository, RouteFilterParams } from '../repositories/route.repository';
import { RedisPublisherService } from './redis-publisher.service';
import { AuditRepository } from '../repositories/audit.repository';
import { createLogger, StructuredLogger } from '@apiguard/shared-logger';
import type { RouteDto, CreateRouteDto, UpdateRouteDto } from '@apiguard/shared-types';

@Injectable()
export class RouteService {
  private logger: StructuredLogger;

  constructor(
    private readonly routeRepo: RouteRepository,
    private readonly redisPublisher: RedisPublisherService,
    private readonly auditRepo: AuditRepository
  ) {
    this.logger = createLogger('route-service');
  }

  async getAllRoutes(params: RouteFilterParams = {}) {
    return this.routeRepo.findAll(params);
  }

  async getActiveRoutes(): Promise<RouteDto[]> {
    return this.routeRepo.findActiveRoutes();
  }

  async getRouteById(id: string): Promise<RouteDto> {
    const route = await this.routeRepo.findById(id);
    if (!route) {
      throw new NotFoundException(`Route with ID '${id}' not found`);
    }
    return route;
  }

  async createRoute(
    dto: CreateRouteDto,
    actor?: { userId?: string; email?: string; role?: string; ip?: string; userAgent?: string }
  ): Promise<RouteDto> {
    this.validateRouteInput(dto.path, dto.targetUrl);

    // Check for duplicate path + method combination
    const existing = await this.routeRepo.findByPathAndMethod(dto.path, dto.method || 'ALL');
    if (existing) {
      throw new ConflictException(`A route already exists for path '${dto.path}' and method '${dto.method || 'ALL'}'`);
    }

    const created = await this.routeRepo.create(dto);

    // Publish Redis Invalidation event to Gateway cluster
    await this.redisPublisher.publishRouteEvent('ROUTE_CREATED', created.id);

    // Audit log
    await this.auditRepo.create({
      actorUserId: actor?.userId,
      actorEmail: actor?.email,
      actorRole: actor?.role,
      action: 'CREATE_ROUTE',
      resourceType: 'ROUTE',
      resourceId: created.id,
      details: { path: created.path, method: created.method, targetUrl: created.targetUrl },
      ipAddress: actor?.ip,
      userAgent: actor?.userAgent,
    });

    this.logger.info('Created new ingress route', { routeId: created.id, path: created.path });
    return created;
  }

  async updateRoute(
    id: string,
    dto: UpdateRouteDto,
    actor?: { userId?: string; email?: string; role?: string; ip?: string; userAgent?: string }
  ): Promise<RouteDto> {
    const existing = await this.routeRepo.findById(id);
    if (!existing) {
      throw new NotFoundException(`Route with ID '${id}' not found`);
    }

    if (dto.path || dto.targetUrl) {
      this.validateRouteInput(dto.path || existing.path, dto.targetUrl || existing.targetUrl);
    }

    if (dto.path && dto.method && (dto.path !== existing.path || dto.method !== existing.method)) {
      const duplicate = await this.routeRepo.findByPathAndMethod(dto.path, dto.method);
      if (duplicate && duplicate.id !== id) {
        throw new ConflictException(`A route already exists for path '${dto.path}' and method '${dto.method}'`);
      }
    }

    const updated = await this.routeRepo.update(id, dto);

    // Publish Redis Invalidation
    await this.redisPublisher.publishRouteEvent('ROUTE_UPDATED', updated.id);

    // Audit log
    await this.auditRepo.create({
      actorUserId: actor?.userId,
      actorEmail: actor?.email,
      actorRole: actor?.role,
      action: 'UPDATE_ROUTE',
      resourceType: 'ROUTE',
      resourceId: updated.id,
      details: { changes: dto },
      ipAddress: actor?.ip,
      userAgent: actor?.userAgent,
    });

    this.logger.info('Updated ingress route', { routeId: updated.id, path: updated.path });
    return updated;
  }

  async toggleRouteStatus(
    id: string,
    enabled: boolean,
    actor?: { userId?: string; email?: string; role?: string; ip?: string; userAgent?: string }
  ): Promise<RouteDto> {
    const existing = await this.getRouteById(id);
    const updated = await this.routeRepo.toggleStatus(id, enabled);

    const eventType = enabled ? 'ROUTE_ENABLED' : 'ROUTE_DISABLED';
    await this.redisPublisher.publishRouteEvent(eventType, id);

    await this.auditRepo.create({
      actorUserId: actor?.userId,
      actorEmail: actor?.email,
      actorRole: actor?.role,
      action: enabled ? 'ENABLE_ROUTE' : 'DISABLE_ROUTE',
      resourceType: 'ROUTE',
      resourceId: id,
      details: { enabled, previous: existing.enabled },
      ipAddress: actor?.ip,
      userAgent: actor?.userAgent,
    });

    return updated;
  }

  async deleteRoute(
    id: string,
    actor?: { userId?: string; email?: string; role?: string; ip?: string; userAgent?: string }
  ): Promise<void> {
    const existing = await this.getRouteById(id);
    await this.routeRepo.delete(id);

    await this.redisPublisher.publishRouteEvent('ROUTE_DELETED', id);

    await this.auditRepo.create({
      actorUserId: actor?.userId,
      actorEmail: actor?.email,
      actorRole: actor?.role,
      action: 'DELETE_ROUTE',
      resourceType: 'ROUTE',
      resourceId: id,
      details: { path: existing.path, method: existing.method },
      ipAddress: actor?.ip,
      userAgent: actor?.userAgent,
    });

    this.logger.info('Deleted ingress route', { routeId: id, path: existing.path });
  }

  private validateRouteInput(path: string, targetUrl: string): void {
    if (!path || !path.startsWith('/')) {
      throw new BadRequestException('Path pattern must start with a forward slash (e.g. /api/v1/orders)');
    }

    try {
      const url = new URL(targetUrl);
      if (!['http:', 'https:'].includes(url.protocol)) {
        throw new BadRequestException('Target URL must use http:// or https:// protocol');
      }
      // SSRF safety check: prevent accessing internal cloud metadata endpoints
      const hostname = url.hostname.toLowerCase();
      if (hostname === '169.254.169.254' || hostname === 'metadata.google.internal') {
        throw new BadRequestException('Target URL points to a restricted metadata service');
      }
    } catch (e: any) {
      if (e instanceof BadRequestException) throw e;
      throw new BadRequestException(`Invalid target URL: ${targetUrl}`);
    }
  }
}
