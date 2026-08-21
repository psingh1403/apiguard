import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { loadProductServiceConfig } from '@apiguard/shared-config';
import { createEventBus, RabbitMQEventBus } from '@apiguard/shared-events';
import {
  BaseDomainEvent,
  OrderCreatedEventPayload,
  OrderCancelledEventPayload,
  InventoryReservedEventPayload,
  InventoryReservationFailedEventPayload,
} from '@apiguard/shared-types';
import { InventoryService } from '../services/inventory.service';
import { createLogger, StructuredLogger } from '@apiguard/shared-logger';
import * as crypto from 'crypto';

@Injectable()
export class ProductEventConsumer implements OnModuleInit, OnModuleDestroy {
  private eventBus: RabbitMQEventBus;
  private logger: StructuredLogger;

  constructor(private readonly inventoryService: InventoryService) {
    const config = loadProductServiceConfig();
    this.logger = createLogger('product-event-consumer');
    this.eventBus = createEventBus(config.RABBITMQ_URL, 'product-service-events');
  }

  async onModuleInit() {
    try {
      await this.eventBus.connect();

      // Subscribe to OrderCreated events
      await this.eventBus.subscribe<OrderCreatedEventPayload>(
        'product-service.order-created',
        'order.created',
        async (event) => {
          await this.handleOrderCreated(event);
        }
      );

      // Subscribe to OrderCancelled events
      await this.eventBus.subscribe<OrderCancelledEventPayload>(
        'product-service.order-cancelled',
        'order.cancelled',
        async (event) => {
          await this.handleOrderCancelled(event);
        }
      );

      this.logger.info('Product event consumers initialized');
    } catch (error) {
      this.logger.error('Failed to initialize product event consumers', error);
    }
  }

  async onModuleDestroy() {
    await this.eventBus.close();
  }

  private async handleOrderCreated(event: BaseDomainEvent<OrderCreatedEventPayload>): Promise<void> {
    const { orderId, items } = event.payload;
    this.logger.info(`Processing inventory reservation for Order ${orderId}`, {
      orderId,
      correlationId: event.correlationId,
    });

    const reservationResult = await this.inventoryService.reserveStock(
      items.map((i) => ({ productId: i.productId, quantity: i.quantity }))
    );

    if (reservationResult.success) {
      const reservedEvent: BaseDomainEvent<InventoryReservedEventPayload> = {
        eventId: `evt_${crypto.randomBytes(8).toString('hex')}`,
        eventType: 'InventoryReserved',
        timestamp: new Date().toISOString(),
        correlationId: event.correlationId,
        payload: {
          orderId,
          reservationSuccess: true,
          reservedItems: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        },
      };

      await this.eventBus.publish('inventory.reserved', reservedEvent);
      this.logger.info(`Inventory reserved successfully for Order ${orderId}`);
    } else {
      const failedEvent: BaseDomainEvent<InventoryReservationFailedEventPayload> = {
        eventId: `evt_${crypto.randomBytes(8).toString('hex')}`,
        eventType: 'InventoryReservationFailed',
        timestamp: new Date().toISOString(),
        correlationId: event.correlationId,
        payload: {
          orderId,
          reservationSuccess: false,
          reason: reservationResult.reason || 'Insufficient stock',
          failedItems: reservationResult.failedItems || [],
        },
      };

      await this.eventBus.publish('inventory.failed', failedEvent);
      this.logger.warn(`Inventory reservation failed for Order ${orderId}`, {
        reason: reservationResult.reason,
      });
    }
  }

  private async handleOrderCancelled(event: BaseDomainEvent<OrderCancelledEventPayload>): Promise<void> {
    const { orderId } = event.payload;
    this.logger.info(`Processing inventory release for cancelled Order ${orderId}`, {
      orderId,
      correlationId: event.correlationId,
    });

    // In a full event, items could be passed to release stock
  }
}
