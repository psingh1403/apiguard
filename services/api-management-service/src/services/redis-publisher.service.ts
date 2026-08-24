import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';
import { loadApiManagementConfig } from '@apiguard/shared-config';
import { createLogger, StructuredLogger } from '@apiguard/shared-logger';

export const REDIS_CHANNELS = {
  ROUTES_EVENTS: 'apiguard:events:routes',
  RATE_LIMITS_EVENTS: 'apiguard:events:ratelimits',
};

export type RouteEventType =
  | 'ROUTE_CREATED'
  | 'ROUTE_UPDATED'
  | 'ROUTE_DELETED'
  | 'ROUTE_ENABLED'
  | 'ROUTE_DISABLED'
  | 'ROUTES_RELOAD';

export type RateLimitEventType =
  | 'RATE_LIMIT_CREATED'
  | 'RATE_LIMIT_UPDATED'
  | 'RATE_LIMIT_DELETED'
  | 'RATE_LIMIT_ENABLED'
  | 'RATE_LIMIT_DISABLED';

export interface RouteEventMessage {
  type: RouteEventType;
  routeId?: string;
  timestamp: string;
}

export interface RateLimitEventMessage {
  type: RateLimitEventType;
  policyId?: string;
  timestamp: string;
}

@Injectable()
export class RedisPublisherService implements OnModuleInit, OnModuleDestroy {
  private redis: Redis;
  private logger: StructuredLogger;
  private isConnected = false;

  constructor() {
    this.logger = createLogger('api-management-redis-publisher');
    const config = loadApiManagementConfig();
    this.redis = new Redis(config.REDIS_URL, {
      maxRetriesPerRequest: 3,
      enableReadyCheck: true,
      retryStrategy: (times) => Math.min(times * 100, 3000),
    });
  }

  async onModuleInit() {
    this.redis.on('connect', () => {
      this.isConnected = true;
      this.logger.info('Connected to Redis for cluster event publishing');
    });

    this.redis.on('error', (err) => {
      this.isConnected = false;
      this.logger.error('Redis connection error in publisher', err);
    });
  }

  async onModuleDestroy() {
    await this.redis.quit();
  }

  async publishRouteEvent(type: RouteEventType, routeId?: string): Promise<void> {
    const payload: RouteEventMessage = {
      type,
      routeId,
      timestamp: new Date().toISOString(),
    };

    try {
      if (this.isConnected) {
        await this.redis.publish(REDIS_CHANNELS.ROUTES_EVENTS, JSON.stringify(payload));
        this.logger.info(`Published route event: ${type}`, { routeId });
      }
    } catch (error) {
      this.logger.error(`Failed to publish route event: ${type}`, error, { routeId });
    }
  }

  async publishRateLimitEvent(type: RateLimitEventType, policyId?: string): Promise<void> {
    const payload: RateLimitEventMessage = {
      type,
      policyId,
      timestamp: new Date().toISOString(),
    };

    try {
      if (this.isConnected) {
        await this.redis.publish(REDIS_CHANNELS.RATE_LIMITS_EVENTS, JSON.stringify(payload));
        this.logger.info(`Published rate limit event: ${type}`, { policyId });
      }
    } catch (error) {
      this.logger.error(`Failed to publish rate limit event: ${type}`, error, { policyId });
    }
  }
}
