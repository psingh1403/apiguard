import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { ConsumerRepository, ConsumerFilterParams } from '../repositories/consumer.repository';
import { ApiKeyRepository } from '../repositories/api-key.repository';
import { AuditRepository } from '../repositories/audit.repository';
import { createLogger, StructuredLogger } from '@apiguard/shared-logger';
import { generateApiKey } from '@apiguard/shared-utils';
import type {
  ConsumerDto,
  CreateConsumerDto,
  UpdateConsumerDto,
  ApiKeyWithSecretDto,
  ConsumerWithGeneratedKeyDto,
  ApiKeyDto,
} from '@apiguard/shared-types';

@Injectable()
export class ConsumerService {
  private logger: StructuredLogger;

  constructor(
    private readonly consumerRepo: ConsumerRepository,
    private readonly apiKeyRepo: ApiKeyRepository,
    private readonly auditRepo: AuditRepository
  ) {
    this.logger = createLogger('consumer-service');
  }

  async getAllConsumers(params: ConsumerFilterParams = {}) {
    return this.consumerRepo.findAll(params);
  }

  async getConsumerById(id: string): Promise<ConsumerDto> {
    const consumer = await this.consumerRepo.findById(id);
    if (!consumer) {
      throw new NotFoundException(`Consumer with ID '${id}' not found`);
    }
    return consumer;
  }

  async createConsumer(
    dto: CreateConsumerDto,
    actor?: { userId?: string; email?: string; role?: string; ip?: string; userAgent?: string }
  ): Promise<ConsumerWithGeneratedKeyDto> {
    if (!dto.name || dto.name.trim().length === 0) {
      throw new BadRequestException('Consumer name is required');
    }

    const createdConsumer = await this.consumerRepo.create(dto);

    // Generate initial live API key
    const keyName = dto.keyName || `${createdConsumer.name} Production Key`;
    const { rawKey, keyHash, keyPrefix } = generateApiKey('ag_live');

    let expiresAt: Date | undefined;
    if (dto.keyExpiresInDays && dto.keyExpiresInDays > 0) {
      expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + dto.keyExpiresInDays);
    }

    const createdKey = await this.apiKeyRepo.create({
      name: keyName,
      prefix: keyPrefix,
      keyHash,
      consumerId: createdConsumer.id,
      scopes: dto.keyScopes && dto.keyScopes.length > 0 ? dto.keyScopes : ['*'],
      expiresAt,
    });

    await this.auditRepo.create({
      actorUserId: actor?.userId,
      actorEmail: actor?.email,
      actorRole: actor?.role,
      action: 'CREATE_CONSUMER',
      resourceType: 'CONSUMER',
      resourceId: createdConsumer.id,
      details: { name: createdConsumer.name, tier: createdConsumer.tier },
      ipAddress: actor?.ip,
      userAgent: actor?.userAgent,
    });

    this.logger.info('Created consumer and API key', {
      consumerId: createdConsumer.id,
      keyId: createdKey.id,
    });

    const refreshedConsumer = await this.getConsumerById(createdConsumer.id);

    return {
      consumer: refreshedConsumer,
      generatedKey: {
        ...createdKey,
        rawKey,
      },
    };
  }

  async updateConsumer(
    id: string,
    dto: UpdateConsumerDto,
    actor?: { userId?: string; email?: string; role?: string; ip?: string; userAgent?: string }
  ): Promise<ConsumerDto> {
    await this.getConsumerById(id);
    const updated = await this.consumerRepo.update(id, dto);

    await this.auditRepo.create({
      actorUserId: actor?.userId,
      actorEmail: actor?.email,
      actorRole: actor?.role,
      action: 'UPDATE_CONSUMER',
      resourceType: 'CONSUMER',
      resourceId: updated.id,
      details: { changes: dto },
      ipAddress: actor?.ip,
      userAgent: actor?.userAgent,
    });

    this.logger.info('Updated consumer', { consumerId: updated.id, name: updated.name });
    return updated;
  }

  async deleteConsumer(
    id: string,
    actor?: { userId?: string; email?: string; role?: string; ip?: string; userAgent?: string }
  ): Promise<void> {
    const existing = await this.getConsumerById(id);
    await this.consumerRepo.delete(id);

    await this.auditRepo.create({
      actorUserId: actor?.userId,
      actorEmail: actor?.email,
      actorRole: actor?.role,
      action: 'DELETE_CONSUMER',
      resourceType: 'CONSUMER',
      resourceId: id,
      details: { name: existing.name },
      ipAddress: actor?.ip,
      userAgent: actor?.userAgent,
    });

    this.logger.info('Deleted consumer', { consumerId: id, name: existing.name });
  }

  async createConsumerKey(
    consumerId: string,
    dto: { name: string; scopes?: string[]; expiresInDays?: number },
    actor?: { userId?: string; email?: string; role?: string; ip?: string; userAgent?: string }
  ): Promise<ApiKeyWithSecretDto> {
    await this.getConsumerById(consumerId);

    const { rawKey, keyHash, keyPrefix } = generateApiKey('ag_live');

    let expiresAt: Date | undefined;
    if (dto.expiresInDays && dto.expiresInDays > 0) {
      expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + dto.expiresInDays);
    }

    const createdKey = await this.apiKeyRepo.create({
      name: dto.name || 'API Key',
      prefix: keyPrefix,
      keyHash,
      consumerId,
      scopes: dto.scopes && dto.scopes.length > 0 ? dto.scopes : ['*'],
      expiresAt,
    });

    await this.auditRepo.create({
      actorUserId: actor?.userId,
      actorEmail: actor?.email,
      actorRole: actor?.role,
      action: 'CREATE_API_KEY',
      resourceType: 'API_KEY',
      resourceId: createdKey.id,
      details: { consumerId, prefix: keyPrefix },
      ipAddress: actor?.ip,
      userAgent: actor?.userAgent,
    });

    return {
      ...createdKey,
      rawKey,
    };
  }

  async rotateConsumerKey(
    consumerId: string,
    keyId: string,
    dto?: { expiresInDays?: number },
    actor?: { userId?: string; email?: string; role?: string; ip?: string; userAgent?: string }
  ): Promise<ApiKeyWithSecretDto> {
    const existing = await this.apiKeyRepo.findById(keyId);
    if (!existing) throw new NotFoundException('API Key not found');

    const { rawKey, keyHash, keyPrefix } = generateApiKey('ag_live');

    let expiresAt: Date | undefined;
    if (dto?.expiresInDays && dto.expiresInDays > 0) {
      expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + dto.expiresInDays);
    } else if (existing.expiresAt) {
      expiresAt = new Date(existing.expiresAt);
    }

    const rotated = await this.apiKeyRepo.updateKeyHash(keyId, keyPrefix, keyHash, expiresAt);
    if (!rotated) throw new NotFoundException('API Key not found');

    await this.auditRepo.create({
      actorUserId: actor?.userId,
      actorEmail: actor?.email,
      actorRole: actor?.role,
      action: 'ROTATE_API_KEY',
      resourceType: 'API_KEY',
      resourceId: keyId,
      details: { consumerId, newPrefix: keyPrefix },
      ipAddress: actor?.ip,
      userAgent: actor?.userAgent,
    });

    return {
      ...rotated,
      rawKey,
    };
  }

  async revokeConsumerKey(
    consumerId: string,
    keyId: string,
    actor?: { userId?: string; email?: string; role?: string; ip?: string; userAgent?: string }
  ): Promise<ApiKeyDto> {
    const revoked = await this.apiKeyRepo.revoke(keyId);
    if (!revoked) throw new NotFoundException('API Key not found');

    await this.auditRepo.create({
      actorUserId: actor?.userId,
      actorEmail: actor?.email,
      actorRole: actor?.role,
      action: 'REVOKE_API_KEY',
      resourceType: 'API_KEY',
      resourceId: keyId,
      details: { consumerId },
      ipAddress: actor?.ip,
      userAgent: actor?.userAgent,
    });

    return revoked;
  }
}
