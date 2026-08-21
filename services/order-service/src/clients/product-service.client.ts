import { Injectable } from '@nestjs/common';
import { loadOrderServiceConfig } from '@apiguard/shared-config';
import { ResilientHttpClient } from '@apiguard/shared-utils';
import { ProductDto } from '@apiguard/shared-types';

@Injectable()
export class ProductServiceClient {
  private client: ResilientHttpClient;

  constructor() {
    const config = loadOrderServiceConfig();
    this.client = new ResilientHttpClient({
      baseURL: config.PRODUCT_SERVICE_URL,
      timeoutMs: 4000,
      maxRetries: 2,
      circuitBreakerThreshold: 3,
    });
  }

  async getProductById(
    productId: string,
    context?: { correlationId?: string; requestId?: string }
  ): Promise<ProductDto | null> {
    try {
      return await this.client.get<ProductDto>(`/api/v1/products/${productId}`, context);
    } catch {
      return null;
    }
  }
}
