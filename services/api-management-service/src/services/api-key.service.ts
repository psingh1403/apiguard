import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { ApiKeyRepository } from '../repositories/api-key.repository';
import {
  ApiKeyDto,
  ApiKeyWithSecretDto,
  CreateApiKeyDto,
  RotateApiKeyDto,
  ApiKeyStatus,
} from '@apiguard/shared-types';
import { generateApiKey, hashApiKey } from '@apiguard/shared-utils';
import { createLogger, StructuredLogger } from '@apiguard/shared-logger';

@Injectable()
export class ApiKeyService {
  private logger: StructuredLogger;

  constructor(private readonly apiKeyRepo: ApiKeyRepository) {
    this.logger = createLogger('api-key-service');
  }

  async getAllApiKeys(userId?: string, status?: ApiKeyStatus): Promise<ApiKeyDto[]> {
    return this.apiKeyRepo.findAll(userId, status);
  }

  async getApiKeyById(id: string): Promise<ApiKeyDto> {
    const key = await this.apiKeyRepo.findById(id);
    if (!key) {
      throw new NotFoundException(`API Key with ID ${id} not found`);
    }
    return key;
  }

  async createApiKey(data: CreateApiKeyDto): Promise<ApiKeyWithSecretDto> {
    if (!data.name || data.name.trim() === '') {
      throw new BadRequestException('API Key name is required');
    }

    const { rawKey, keyHash, keyPrefix } = generateApiKey('ag_live');

    let expiresAt: Date | undefined;
    if (data.expiresInDays && data.expiresInDays > 0) {
      expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + data.expiresInDays);
    }

    const created = await this.apiKeyRepo.create({
      name: data.name.trim(),
      prefix: keyPrefix,
      keyHash,
      userId: data.userId,
      scopes: data.scopes && data.scopes.length > 0 ? data.scopes : ['*'],
      expiresAt,
    });

    this.logger.info(`API Key created: ${created.name} (prefix: ${created.prefix})`, {
      keyId: created.id,
      userId: created.userId || undefined,
    });

    // Return the full secret ONLY ONCE
    return {
      ...created,
      rawKey,
    };
  }

  async validateApiKey(
    rawKey: string,
    requiredScope?: string
  ): Promise<{ valid: boolean; apiKey: ApiKeyDto | null; error?: string }> {
    if (!rawKey || rawKey.trim() === '') {
      return { valid: false, apiKey: null, error: 'Empty API key' };
    }

    const keyHash = hashApiKey(rawKey);
    const key = await this.apiKeyRepo.findByKeyHash(keyHash);

    if (!key) {
      return { valid: false, apiKey: null, error: 'Invalid API key' };
    }

    if (key.status === 'REVOKED') {
      return { valid: false, apiKey: key, error: 'API key is revoked' };
    }

    if (key.expiresAt && new Date(key.expiresAt) < new Date()) {
      return { valid: false, apiKey: key, error: 'API key is expired' };
    }

    if (requiredScope) {
      const hasScope =
        key.scopes.includes('*') ||
        key.scopes.includes('admin:*') ||
        key.scopes.includes(requiredScope);

      if (!hasScope) {
        return { valid: false, apiKey: key, error: `Missing required scope: ${requiredScope}` };
      }
    }

    // Record usage timestamp asynchronously
    this.apiKeyRepo.recordUsage(key.id).catch((err) => {
      this.logger.error('Failed to record API key usage', err);
    });

    return { valid: true, apiKey: key };
  }

  async revokeApiKey(id: string): Promise<ApiKeyDto> {
    const revoked = await this.apiKeyRepo.revoke(id);
    if (!revoked) {
      throw new NotFoundException(`API Key with ID ${id} not found`);
    }
    this.logger.warn(`API Key revoked: ${id}`);
    return revoked;
  }

  async rotateApiKey(id: string, data?: RotateApiKeyDto): Promise<ApiKeyWithSecretDto> {
    const existing = await this.getApiKeyById(id);
    const { rawKey, keyHash, keyPrefix } = generateApiKey('ag_live');

    let expiresAt: Date | undefined;
    if (data?.expiresInDays && data.expiresInDays > 0) {
      expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + data.expiresInDays);
    } else if (existing.expiresAt) {
      expiresAt = new Date(existing.expiresAt);
    }

    const rotated = await this.apiKeyRepo.updateKeyHash(id, keyPrefix, keyHash, expiresAt);
    if (!rotated) {
      throw new NotFoundException(`API Key with ID ${id} not found`);
    }

    this.logger.info(`API Key rotated: ${id} (new prefix: ${keyPrefix})`);

    return {
      ...rotated,
      rawKey,
    };
  }

  async deleteApiKey(id: string): Promise<void> {
    const deleted = await this.apiKeyRepo.delete(id);
    if (!deleted) {
      throw new NotFoundException(`API Key with ID ${id} not found`);
    }
  }
}
