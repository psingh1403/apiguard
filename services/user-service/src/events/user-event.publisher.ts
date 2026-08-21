import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { loadUserServiceConfig } from '@apiguard/shared-config';
import { createEventBus, RabbitMQEventBus } from '@apiguard/shared-events';
import { UserCreatedEventPayload, BaseDomainEvent } from '@apiguard/shared-types';
import { generateCorrelationId } from '@apiguard/shared-utils';
import * as crypto from 'crypto';

@Injectable()
export class UserEventPublisher implements OnModuleInit, OnModuleDestroy {
  private eventBus: RabbitMQEventBus;

  constructor() {
    const config = loadUserServiceConfig();
    this.eventBus = createEventBus(config.RABBITMQ_URL, 'user-service-events');
  }

  async onModuleInit() {
    try {
      await this.eventBus.connect();
    } catch {
      // Continue startup; connection will retry upon publish
    }
  }

  async onModuleDestroy() {
    await this.eventBus.close();
  }

  async publishUserCreated(
    payload: UserCreatedEventPayload,
    correlationId = generateCorrelationId()
  ): Promise<void> {
    const event: BaseDomainEvent<UserCreatedEventPayload> = {
      eventId: `evt_${crypto.randomBytes(8).toString('hex')}`,
      eventType: 'UserCreated',
      timestamp: new Date().toISOString(),
      correlationId,
      payload,
    };

    await this.eventBus.publish('user.created', event);
  }
}
