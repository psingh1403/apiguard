import { RouteService } from '../src/services/route.service';
import { RouteRepository } from '../src/repositories/route.repository';
import { RedisPublisherService } from '../src/services/redis-publisher.service';
import { AuditRepository } from '../src/repositories/audit.repository';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';

type MockType<T> = {
  [P in keyof T]?: jest.Mock<any>;
};

describe('RouteService & Dynamic Ingress Routing Tests', () => {
  let routeService: RouteService;
  let mockRouteRepo: MockType<RouteRepository>;
  let mockRedisPublisher: MockType<RedisPublisherService>;
  let mockAuditRepo: MockType<AuditRepository>;

  beforeEach(() => {
    mockRouteRepo = {
      findAll: jest.fn(),
      findActiveRoutes: jest.fn(),
      findById: jest.fn(),
      findByPathAndMethod: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      toggleStatus: jest.fn(),
    };

    mockRedisPublisher = {
      publishRouteEvent: jest.fn().mockResolvedValue(undefined),
    };

    mockAuditRepo = {
      create: jest.fn().mockResolvedValue({} as any),
    };

    routeService = new RouteService(
      mockRouteRepo as unknown as RouteRepository,
      mockRedisPublisher as unknown as RedisPublisherService,
      mockAuditRepo as unknown as AuditRepository
    );
  });

  it('1. should create a valid route and publish ROUTE_CREATED Redis event', async () => {
    mockRouteRepo.findByPathAndMethod!.mockResolvedValue(null);
    mockRouteRepo.create!.mockResolvedValue({
      id: 'route-123',
      name: 'User Orders Route',
      path: '/api/v1/orders/user',
      method: 'GET',
      serviceId: 'order-service',
      targetUrl: 'http://localhost:3003/orders',
      authType: 'JWT',
      timeoutMs: 5000,
      retryCount: 2,
      corsEnabled: true,
      enabled: true,
      plugins: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    const result = await routeService.createRoute({
      name: 'User Orders Route',
      path: '/api/v1/orders/user',
      method: 'GET',
      serviceId: 'order-service',
      targetUrl: 'http://localhost:3003/orders',
      authType: 'JWT',
    });

    expect(result.id).toBe('route-123');
    expect(mockRedisPublisher.publishRouteEvent).toHaveBeenCalledWith('ROUTE_CREATED', 'route-123');
    expect(mockAuditRepo.create).toHaveBeenCalled();
  });

  it('2. should reject route creation if path does not start with /', async () => {
    await expect(
      routeService.createRoute({
        name: 'Invalid Route',
        path: 'invalid-path',
        method: 'GET',
        serviceId: 'srv-1',
        targetUrl: 'http://localhost:3001/api',
      })
    ).rejects.toThrow(BadRequestException);
  });

  it('3. should reject route creation with duplicate path and method', async () => {
    mockRouteRepo.findByPathAndMethod!.mockResolvedValue({
      id: 'existing-id',
    } as any);

    await expect(
      routeService.createRoute({
        name: 'Duplicate Route',
        path: '/api/v1/orders',
        method: 'GET',
        serviceId: 'srv-1',
        targetUrl: 'http://localhost:3003/api',
      })
    ).rejects.toThrow(ConflictException);
  });

  it('4. should reject SSRF attempts targeting cloud metadata services', async () => {
    await expect(
      routeService.createRoute({
        name: 'SSRF Attack Route',
        path: '/api/v1/meta',
        method: 'GET',
        serviceId: 'srv-1',
        targetUrl: 'http://169.254.169.254/latest/meta-data',
      })
    ).rejects.toThrow(BadRequestException);
  });

  it('5. should toggle route status and publish ROUTE_ENABLED / ROUTE_DISABLED event', async () => {
    mockRouteRepo.findById!.mockResolvedValue({
      id: 'route-123',
      enabled: false,
    } as any);

    mockRouteRepo.toggleStatus!.mockResolvedValue({
      id: 'route-123',
      enabled: true,
    } as any);

    const updated = await routeService.toggleRouteStatus('route-123', true);
    expect(updated.enabled).toBe(true);
    expect(mockRedisPublisher.publishRouteEvent).toHaveBeenCalledWith('ROUTE_ENABLED', 'route-123');
  });

  it('6. should delete route and publish ROUTE_DELETED event', async () => {
    mockRouteRepo.findById!.mockResolvedValue({
      id: 'route-123',
      path: '/api/v1/test',
    } as any);
    mockRouteRepo.delete!.mockResolvedValue(true);

    await routeService.deleteRoute('route-123');
    expect(mockRedisPublisher.publishRouteEvent).toHaveBeenCalledWith('ROUTE_DELETED', 'route-123');
  });
});
