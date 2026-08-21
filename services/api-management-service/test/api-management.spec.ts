import { Test, TestingModule } from '@nestjs/testing';
import { ServiceRegistryService } from '../src/services/service-registry.service';
import { ApiRegistryService } from '../src/services/api-registry.service';
import { ApiVersionService } from '../src/services/api-version.service';
import { ApiKeyService } from '../src/services/api-key.service';
import { ServiceRepository } from '../src/repositories/service.repository';
import { ApiRepository } from '../src/repositories/api.repository';
import { ApiVersionRepository } from '../src/repositories/api-version.repository';
import { ApiKeyRepository } from '../src/repositories/api-key.repository';
import { DatabaseService } from '../src/database/database.service';
import { generateApiKey, hashApiKey } from '@apiguard/shared-utils';

describe('API Management Service — Unit Tests', () => {
  let serviceRegistry: ServiceRegistryService;
  let apiRegistry: ApiRegistryService;
  let versionService: ApiVersionService;
  let apiKeyService: ApiKeyService;

  const mockDbService = {
    query: jest.fn(),
    healthCheck: jest.fn().mockResolvedValue(true),
  };

  const mockServiceRepo = {
    findAll: jest.fn(),
    findById: jest.fn(),
    findBySlug: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };

  const mockApiRepo = {
    findAll: jest.fn(),
    findById: jest.fn(),
    findBySlug: jest.fn(),
    findByBasePath: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };

  const mockVersionRepo = {
    findByApiId: jest.fn(),
    findByApiIdAndVersion: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };

  const mockApiKeyRepo = {
    findAll: jest.fn(),
    findById: jest.fn(),
    findByKeyHash: jest.fn(),
    create: jest.fn(),
    recordUsage: jest.fn().mockResolvedValue(undefined),
    revoke: jest.fn(),
    updateKeyHash: jest.fn(),
    delete: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ServiceRegistryService,
        ApiRegistryService,
        ApiVersionService,
        ApiKeyService,
        { provide: DatabaseService, useValue: mockDbService },
        { provide: ServiceRepository, useValue: mockServiceRepo },
        { provide: ApiRepository, useValue: mockApiRepo },
        { provide: ApiVersionRepository, useValue: mockVersionRepo },
        { provide: ApiKeyRepository, useValue: mockApiKeyRepo },
      ],
    }).compile();

    serviceRegistry = module.get<ServiceRegistryService>(ServiceRegistryService);
    apiRegistry = module.get<ApiRegistryService>(ApiRegistryService);
    versionService = module.get<ApiVersionService>(ApiVersionService);
    apiKeyService = module.get<ApiKeyService>(ApiKeyService);
  });

  describe('ServiceRegistryService', () => {
    it('should list all registered services', async () => {
      mockServiceRepo.findAll.mockResolvedValue([
        { id: '1', name: 'User Service', slug: 'user-service', status: 'UP' },
      ]);
      const result = await serviceRegistry.getAllServices();
      expect(result).toHaveLength(1);
      expect(result[0].name).toBe('User Service');
    });

    it('should prevent creating duplicate services with the same slug', async () => {
      mockServiceRepo.findBySlug.mockResolvedValue({ id: '1', slug: 'user-service' });
      await expect(
        serviceRegistry.createService({
          name: 'User Service',
          host: 'localhost',
          port: 3001,
        })
      ).rejects.toThrow();
    });
  });

  describe('ApiRegistryService', () => {
    it('should create API linked to valid service', async () => {
      mockServiceRepo.findById.mockResolvedValue({ id: 'srv-1', name: 'User Service', baseUrl: 'http://localhost:3001' });
      mockApiRepo.findBySlug.mockResolvedValue(null);
      mockApiRepo.create.mockResolvedValue({
        id: 'api-1',
        name: 'Auth API',
        serviceId: 'srv-1',
        basePath: '/api/v1/auth',
      });

      const created = await apiRegistry.createApi({
        name: 'Auth API',
        serviceId: 'srv-1',
        basePath: '/api/v1/auth',
        upstreamUrl: 'http://localhost:3001/api/v1/auth',
      });

      expect(created.name).toBe('Auth API');
      expect(created.serviceId).toBe('srv-1');
    });

    it('should reject API creation if referenced service does not exist', async () => {
      mockServiceRepo.findById.mockResolvedValue(null);
      await expect(
        apiRegistry.createApi({
          name: 'Missing Service API',
          serviceId: 'invalid-id',
          basePath: '/test',
          upstreamUrl: 'http://localhost:9999/test',
        })
      ).rejects.toThrow();
    });
  });

  describe('ApiVersionService', () => {
    it('should prevent reactivation of a SUNSET version', async () => {
      mockApiRepo.findById.mockResolvedValue({ id: 'api-1', name: 'Products API' });
      mockVersionRepo.findByApiIdAndVersion.mockResolvedValue({
        id: 'ver-1',
        apiId: 'api-1',
        version: 'v1',
        status: 'SUNSET',
      });

      await expect(
        versionService.updateVersion('api-1', 'v1', { status: 'ACTIVE' })
      ).rejects.toThrow('Cannot reactivate a sunset version');
    });
  });

  describe('ApiKeyService — Security & Lifecycle', () => {
    it('should generate a secure key, store hash only, and return secret once', async () => {
      mockApiKeyRepo.create.mockImplementation((data) => {
        expect(data.keyHash).toBeDefined();
        expect(data.prefix).toMatch(/^ag_live_/);
        return Promise.resolve({
          id: 'key-1',
          name: data.name,
          prefix: data.prefix,
          status: 'ACTIVE',
          scopes: data.scopes,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      });

      const result = await apiKeyService.createApiKey({
        name: 'Production Key',
        scopes: ['products:read', 'orders:read'],
        expiresInDays: 30,
      });

      expect(result.rawKey).toBeDefined();
      expect(result.rawKey.startsWith('ag_live_')).toBe(true);
      expect(result.name).toBe('Production Key');
      expect(result.scopes).toEqual(['products:read', 'orders:read']);
    });

    it('should successfully validate an active API key with valid scope', async () => {
      const { rawKey, keyHash } = generateApiKey('ag_live');
      mockApiKeyRepo.findByKeyHash.mockResolvedValue({
        id: 'key-123',
        name: 'Test Key',
        status: 'ACTIVE',
        scopes: ['orders:read', 'orders:write'],
        expiresAt: null,
      });

      const validation = await apiKeyService.validateApiKey(rawKey, 'orders:read');
      expect(validation.valid).toBe(true);
      expect(validation.apiKey?.id).toBe('key-123');
      expect(mockApiKeyRepo.recordUsage).toHaveBeenCalledWith('key-123');
    });

    it('should reject validation for revoked API key', async () => {
      const { rawKey } = generateApiKey('ag_live');
      mockApiKeyRepo.findByKeyHash.mockResolvedValue({
        id: 'key-revoked',
        status: 'REVOKED',
        scopes: ['*'],
      });

      const validation = await apiKeyService.validateApiKey(rawKey);
      expect(validation.valid).toBe(false);
      expect(validation.error).toBe('API key is revoked');
    });

    it('should reject validation when required scope is missing', async () => {
      const { rawKey } = generateApiKey('ag_live');
      mockApiKeyRepo.findByKeyHash.mockResolvedValue({
        id: 'key-limited',
        status: 'ACTIVE',
        scopes: ['products:read'],
      });

      const validation = await apiKeyService.validateApiKey(rawKey, 'admin:*');
      expect(validation.valid).toBe(false);
      expect(validation.error).toContain('Missing required scope');
    });
  });
});
