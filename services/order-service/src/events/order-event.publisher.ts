import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { loadOrderServiceConfig } from '@apiguard/shared-config';
import { createEventBus, RabbitMQEventBus } from '@apiguard/shared-events';
import {
  BaseDomainEvent,
  OrderCreatedEventPayload,
  OrderConfirmedEventPayload,
  OrderCancelledEventPayload,
} from '@apiguard/shared-types';
import { generateCorrelationId } from '@apiguard/shared-utils';
import * as crypto from 'crypto';

@Injectable()
export class OrderEventPublisher implements OnModuleInit, OnModuleDestroy {
  private eventBus: RabbitMQEventBus;

  constructor() {
    const config = loadOrderServiceConfig();
    this.eventBus = createEventBus(config.RABBITMQ_URL, 'order-service-publisher');
  }

  async onModuleInit() {
    try {
      await this.eventBus.connect();
    } catch {
      // Reconnection handled on publish
    }
  }

  async onModuleDestroy() {
    await this.eventBus.close();
  }

  async publishOrderCreated(
    payload: OrderCreatedEventPayload,
    correlationId = generateCorrelationId()
  ): Promise<void> {
    const event: BaseDomainEvent<OrderCreatedEventPayload> = {
      eventId: `evt_${crypto.randomBytes(8).toString('hex')}`,
      eventType: 'OrderCreated',
      timestamp: new Date().toISOString(),
      correlationId,
      payload,
    };

    await this.eventBus.publish('order.created', event);
  }

  async publishOrderConfirmed(
    payload: OrderConfirmedEventPayload,
    correlationId = generateCorrelationId()
  ): Promise<void> {
    const event: BaseDomainEvent<OrderConfirmedEventPayload> = {
      eventId: `evt_${crypto.randomBytes(8).toString('hex')}`,
      eventType: 'OrderConfirmed',
      timestamp: new Date().toISOString(),
      correlationId,
      payload,
    };

    await this.eventBus.publish('order.confirmed', event);
  }

  async publishOrderCancelled(
    payload: OrderCancelledEventPayload,
    correlationId = generateCorrelationId()
  ): Promise<void> {
    const event: BaseDomainEvent<OrderCancelledEventPayload> = {
      eventId: `evt_${crypto.randomBytes(8).toString('hex')}`,
      eventType: 'OrderCancelled',
      timestamp: new Date().toISOString(),
      correlationId,
      payload,
    };

    await this.eventBus.publish('order.cancelled', event);
  }
}
