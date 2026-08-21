import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { loadOrderServiceConfig } from '@apiguard/shared-config';
import { createEventBus, RabbitMQEventBus } from '@apiguard/shared-events';
import {
  BaseDomainEvent,
  InventoryReservedEventPayload,
  InventoryReservationFailedEventPayload,
} from '@apiguard/shared-types';
import { OrderRepository } from '../repositories/order.repository';
import { createLogger, StructuredLogger } from '@apiguard/shared-logger';

@Injectable()
export class OrderEventConsumer implements OnModuleInit, OnModuleDestroy {
  private eventBus: RabbitMQEventBus;
  private logger: StructuredLogger;

  constructor(private readonly orderRepo: OrderRepository) {
    const config = loadOrderServiceConfig();
    this.logger = createLogger('order-event-consumer');
    this.eventBus = createEventBus(config.RABBITMQ_URL, 'order-service-consumer');
  }

  async onModuleInit() {
    try {
      await this.eventBus.connect();

      // Subscribe to InventoryReserved
      await this.eventBus.subscribe<InventoryReservedEventPayload>(
        'order-service.inventory-reserved',
        'inventory.reserved',
        async (event) => {
          await this.handleInventoryReserved(event);
        }
      );

      // Subscribe to InventoryReservationFailed
      await this.eventBus.subscribe<InventoryReservationFailedEventPayload>(
        'order-service.inventory-failed',
        'inventory.failed',
        async (event) => {
          await this.handleInventoryFailed(event);
        }
      );

      this.logger.info('Order event consumers initialized');
    } catch (error) {
      this.logger.error('Failed to initialize order event consumers', error);
    }
  }

  async onModuleDestroy() {
    await this.eventBus.close();
  }

  private async handleInventoryReserved(
    event: BaseDomainEvent<InventoryReservedEventPayload>
  ): Promise<void> {
    const { orderId } = event.payload;
    this.logger.info(`Inventory reserved for Order ${orderId}. Transitioning to CONFIRMED.`, {
      orderId,
      correlationId: event.correlationId,
    });

    await this.orderRepo.updateOrderStatus(orderId, 'CONFIRMED', 'system:inventory_service');
  }

  private async handleInventoryFailed(
    event: BaseDomainEvent<InventoryReservationFailedEventPayload>
  ): Promise<void> {
    const { orderId, reason } = event.payload;
    this.logger.warn(`Inventory reservation failed for Order ${orderId}. Transitioning to CANCELLED.`, {
      orderId,
      reason,
      correlationId: event.correlationId,
    });

    await this.orderRepo.updateOrderStatus(orderId, 'CANCELLED', `system:out_of_stock:${reason}`);
  }
}
