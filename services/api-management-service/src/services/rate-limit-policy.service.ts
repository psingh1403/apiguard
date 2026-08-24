import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { RateLimitRepository, RateLimitFilterParams } from '../repositories/rate-limit.repository';
import { RedisPublisherService } from './redis-publisher.service';
import { AuditRepository } from '../repositories/audit.repository';
import { createLogger, StructuredLogger } from '@apiguard/shared-logger';
import type { RateLimitPolicyDto, CreateRateLimitPolicyDto, UpdateRateLimitPolicyDto } from '@apiguard/shared-types';

@Injectable()
export class RateLimitPolicyService {
  private logger: StructuredLogger;

  constructor(
    private readonly rateLimitRepo: RateLimitRepository,
    private readonly redisPublisher: RedisPublisherService,
    private readonly auditRepo: AuditRepository
  ) {
    this.logger = createLogger('rate-limit-service');
  }

  async getAllPolicies(params: RateLimitFilterParams = {}) {
    return this.rateLimitRepo.findAll(params);
  }

  async getPolicyById(id: string): Promise<RateLimitPolicyDto> {
    const policy = await this.rateLimitRepo.findById(id);
    if (!policy) {
      throw new NotFoundException(`Rate limit policy with ID '${id}' not found`);
    }
    return policy;
  }

  async createPolicy(
    dto: CreateRateLimitPolicyDto,
    actor?: { userId?: string; email?: string; role?: string; ip?: string; userAgent?: string }
  ): Promise<RateLimitPolicyDto> {
    if (!dto.name || dto.name.trim().length === 0) {
      throw new BadRequestException('Policy name is required');
    }
    if (!dto.limit || dto.limit <= 0) {
      throw new BadRequestException('Rate limit must be greater than zero');
    }

    const created = await this.rateLimitRepo.create(dto);

    await this.redisPublisher.publishRateLimitEvent('RATE_LIMIT_CREATED', created.id);

    await this.auditRepo.create({
      actorUserId: actor?.userId,
      actorEmail: actor?.email,
      actorRole: actor?.role,
      action: 'CREATE_RATE_LIMIT',
      resourceType: 'RATE_LIMIT_POLICY',
      resourceId: created.id,
      details: { name: created.name, limit: created.limit, window: created.window },
      ipAddress: actor?.ip,
      userAgent: actor?.userAgent,
    });

    this.logger.info('Created rate limit policy', { policyId: created.id, name: created.name });
    return created;
  }

  async updatePolicy(
    id: string,
    dto: UpdateRateLimitPolicyDto,
    actor?: { userId?: string; email?: string; role?: string; ip?: string; userAgent?: string }
  ): Promise<RateLimitPolicyDto> {
    await this.getPolicyById(id);

    if (dto.limit !== undefined && dto.limit <= 0) {
      throw new BadRequestException('Rate limit must be greater than zero');
    }

    const updated = await this.rateLimitRepo.update(id, dto);

    await this.redisPublisher.publishRateLimitEvent('RATE_LIMIT_UPDATED', updated.id);

    await this.auditRepo.create({
      actorUserId: actor?.userId,
      actorEmail: actor?.email,
      actorRole: actor?.role,
      action: 'UPDATE_RATE_LIMIT',
      resourceType: 'RATE_LIMIT_POLICY',
      resourceId: updated.id,
      details: { changes: dto },
      ipAddress: actor?.ip,
      userAgent: actor?.userAgent,
    });

    this.logger.info('Updated rate limit policy', { policyId: updated.id, name: updated.name });
    return updated;
  }

  async togglePolicyStatus(
    id: string,
    enabled: boolean,
    actor?: { userId?: string; email?: string; role?: string; ip?: string; userAgent?: string }
  ): Promise<RateLimitPolicyDto> {
    const existing = await this.getPolicyById(id);
    const updated = await this.rateLimitRepo.update(id, { enabled });

    const eventType = enabled ? 'RATE_LIMIT_ENABLED' : 'RATE_LIMIT_DISABLED';
    await this.redisPublisher.publishRateLimitEvent(eventType, id);

    await this.auditRepo.create({
      actorUserId: actor?.userId,
      actorEmail: actor?.email,
      actorRole: actor?.role,
      action: enabled ? 'ENABLE_RATE_LIMIT' : 'DISABLE_RATE_LIMIT',
      resourceType: 'RATE_LIMIT_POLICY',
      resourceId: id,
      details: { enabled, previous: existing.enabled },
      ipAddress: actor?.ip,
      userAgent: actor?.userAgent,
    });

    return updated;
  }

  async deletePolicy(
    id: string,
    actor?: { userId?: string; email?: string; role?: string; ip?: string; userAgent?: string }
  ): Promise<void> {
    const existing = await this.getPolicyById(id);
    await this.rateLimitRepo.delete(id);

    await this.redisPublisher.publishRateLimitEvent('RATE_LIMIT_DELETED', id);

    await this.auditRepo.create({
      actorUserId: actor?.userId,
      actorEmail: actor?.email,
      actorRole: actor?.role,
      action: 'DELETE_RATE_LIMIT',
      resourceType: 'RATE_LIMIT_POLICY',
      resourceId: id,
      details: { name: existing.name },
      ipAddress: actor?.ip,
      userAgent: actor?.userAgent,
    });

    this.logger.info('Deleted rate limit policy', { policyId: id, name: existing.name });
  }
}
