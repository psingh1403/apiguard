import { Injectable } from '@nestjs/common';
import { loadOrderServiceConfig } from '@apiguard/shared-config';
import { ResilientHttpClient } from '@apiguard/shared-utils';
import { UserDto } from '@apiguard/shared-types';

@Injectable()
export class UserServiceClient {
  private client: ResilientHttpClient;

  constructor() {
    const config = loadOrderServiceConfig();
    this.client = new ResilientHttpClient({
      baseURL: config.USER_SERVICE_URL,
      timeoutMs: 4000,
      maxRetries: 2,
      circuitBreakerThreshold: 3,
    });
  }

  async getUserById(
    userId: string,
    context?: { correlationId?: string; requestId?: string }
  ): Promise<UserDto | null> {
    try {
      return await this.client.get<UserDto>(`/api/v1/users/${userId}`, context);
    } catch {
      return null;
    }
  }
}
