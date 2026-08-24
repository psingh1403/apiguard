import { ConsumerService } from '../src/services/consumer.service';
import { ConsumerRepository } from '../src/repositories/consumer.repository';
import { ApiKeyRepository } from '../src/repositories/api-key.repository';
import { AuditRepository } from '../src/repositories/audit.repository';

type MockType<T> = {
  [P in keyof T]?: jest.Mock<any>;
};

describe('ConsumerService & Key Management Tests', () => {
  let consumerService: ConsumerService;
  let mockConsumerRepo: MockType<ConsumerRepository>;
  let mockApiKeyRepo: MockType<ApiKeyRepository>;
  let mockAuditRepo: MockType<AuditRepository>;

  beforeEach(() => {
    mockConsumerRepo = {
      findAll: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };

    mockApiKeyRepo = {
      findAll: jest.fn(),
      findById: jest.fn(),
      findByKeyHash: jest.fn(),
      create: jest.fn(),
      updateKeyHash: jest.fn(),
      revoke: jest.fn(),
      delete: jest.fn(),
    };

    mockAuditRepo = {
      create: jest.fn().mockResolvedValue({} as any),
    };

    consumerService = new ConsumerService(
      mockConsumerRepo as unknown as ConsumerRepository,
      mockApiKeyRepo as unknown as ApiKeyRepository,
      mockAuditRepo as unknown as AuditRepository
    );
  });

  it('1. should create a consumer and generate an API key with rawKey returned once', async () => {
    mockConsumerRepo.create!.mockResolvedValue({
      id: 'csm-100',
      name: 'Acme Corp',
      slug: 'acme-corp',
      tier: 'ENTERPRISE',
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    mockApiKeyRepo.create!.mockResolvedValue({
      id: 'key-100',
      name: 'Acme Corp Primary Key',
      prefix: 'ag_live_dev',
      status: 'ACTIVE',
      scopes: ['*'],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    mockConsumerRepo.findById!.mockResolvedValue({
      id: 'csm-100',
      name: 'Acme Corp',
      slug: 'acme-corp',
      tier: 'ENTERPRISE',
      status: 'ACTIVE',
      apiKeys: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    const result = await consumerService.createConsumer({
      name: 'Acme Corp',
      tier: 'ENTERPRISE',
    });

    expect(result.consumer.id).toBe('csm-100');
    expect(result.generatedKey.rawKey).toMatch(/^ag_live_/);
    expect(mockApiKeyRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        consumerId: 'csm-100',
        prefix: expect.stringMatching(/^ag_live_/),
        keyHash: expect.any(String),
      })
    );
  });
});
