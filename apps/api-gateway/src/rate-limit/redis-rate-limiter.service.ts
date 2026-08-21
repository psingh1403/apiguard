import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';
import { loadGatewayConfig } from '@apiguard/shared-config';
import { createLogger, StructuredLogger } from '@apiguard/shared-logger';
import { rateLimitViolationsTotal } from '@apiguard/shared-observability';

export interface RateLimitCheckResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetSeconds: number;
}

@Injectable()
export class RedisRateLimiterService implements OnModuleInit, OnModuleDestroy {
  private redis: Redis;
  private logger: StructuredLogger;
  private isConnected = false;

  constructor() {
    this.logger = createLogger('gateway-rate-limiter');
    const config = loadGatewayConfig();
    this.redis = new Redis(config.REDIS_URL, {
      maxRetriesPerRequest: 3,
      enableReadyCheck: true,
      retryStrategy: (times) => Math.min(times * 100, 3000),
    });
  }

  async onModuleInit() {
    this.redis.on('connect', () => {
      this.isConnected = true;
      this.logger.info('Connected to Redis for distributed rate limiting');
    });

    this.redis.on('error', (err) => {
      this.isConnected = false;
      this.logger.error('Redis connection error in rate limiter', err);
    });
  }

  async onModuleDestroy() {
    await this.redis.quit();
  }

  async checkRateLimit(
    clientId: string,
    route: string,
    limit = 100,
    windowSeconds = 60
  ): Promise<RateLimitCheckResult> {
    if (!this.isConnected) {
      // Fail-open strategy if Redis is temporarily unreachable
      return { allowed: true, limit, remaining: limit, resetSeconds: 0 };
    }

    const currentMinute = Math.floor(Date.now() / 1000 / windowSeconds);
    const key = `apiguard:ratelimit:${clientId}:${route}:${currentMinute}`;

    try {
      const results = await this.redis
        .multi()
        .incr(key)
        .ttl(key)
        .exec();

      if (!results) {
        return { allowed: true, limit, remaining: limit, resetSeconds: 0 };
      }

      const count = results[0][1] as number;
      let ttl = results[1][1] as number;

      // If key is new (ttl is -1), set expiry
      if (ttl === -1) {
        await this.redis.expire(key, windowSeconds);
        ttl = windowSeconds;
      }

      const remaining = Math.max(0, limit - count);
      const allowed = count <= limit;

      if (!allowed) {
        rateLimitViolationsTotal.inc({
          service: 'api-gateway',
          route,
          dimension: 'ip_or_user',
        });
        this.logger.warn(`Rate limit exceeded for client: ${clientId} on route: ${route}`, {
          count,
          limit,
          windowSeconds,
        });
      }

      return {
        allowed,
        limit,
        remaining,
        resetSeconds: Math.max(1, ttl),
      };
    } catch (error) {
      this.logger.error('Error checking rate limit in Redis', error);
      return { allowed: true, limit, remaining: limit, resetSeconds: 0 };
    }
  }
}
