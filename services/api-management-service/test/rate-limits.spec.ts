import { RateLimitPolicyService } from '../src/services/rate-limit-policy.service';
import { RateLimitRepository } from '../src/repositories/rate-limit.repository';
import { RedisPublisherService } from '../src/services/redis-publisher.service';
import { AuditRepository } from '../src/repositories/audit.repository';
import { BadRequestException } from '@nestjs/common';

type MockType<T> = {
  [P in keyof T]?: jest.Mock<any>;
};

describe('RateLimitPolicyService Tests', () => {
  let rateLimitService: RateLimitPolicyService;
  let mockRateLimitRepo: MockType<RateLimitRepository>;
  let mockRedisPublisher: MockType<RedisPublisherService>;
  let mockAuditRepo: MockType<AuditRepository>;

  beforeEach(() => {
    mockRateLimitRepo = {
      findAll: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };

    mockRedisPublisher = {
      publishRateLimitEvent: jest.fn().mockResolvedValue(undefined),
    };

    mockAuditRepo = {
      create: jest.fn().mockResolvedValue({} as any),
    };

    rateLimitService = new RateLimitPolicyService(
      mockRateLimitRepo as unknown as RateLimitRepository,
      mockRedisPublisher as unknown as RedisPublisherService,
      mockAuditRepo as unknown as AuditRepository
    );
  });

  it('1. should create a valid rate limit policy and publish RATE_LIMIT_CREATED event', async () => {
    mockRateLimitRepo.create!.mockResolvedValue({
      id: 'pol-100',
      name: 'Tier 1 Policy',
      scope: 'IP',
      limit: 100,
      window: 'MINUTE',
      windowSeconds: 60,
      burstLimit: 20,
      action: 'BLOCK',
      statusCode: 429,
      enabled: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    const result = await rateLimitService.createPolicy({
      name: 'Tier 1 Policy',
      limit: 100,
      window: 'MINUTE',
    });

    expect(result.id).toBe('pol-100');
    expect(mockRedisPublisher.publishRateLimitEvent).toHaveBeenCalledWith('RATE_LIMIT_CREATED', 'pol-100');
    expect(mockAuditRepo.create).toHaveBeenCalled();
  });

  it('2. should reject policy creation with zero or negative limit', async () => {
    await expect(
      rateLimitService.createPolicy({
        name: 'Invalid Policy',
        limit: 0,
      })
    ).rejects.toThrow(BadRequestException);
  });
});
