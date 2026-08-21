import * as amqp from 'amqplib';
import { BaseDomainEvent } from '@apiguard/shared-types';
import { createLogger, StructuredLogger } from '@apiguard/shared-logger';

export const APIGUARD_EVENT_EXCHANGE = 'apiguard.events';

export type EventHandler<T = unknown> = (event: BaseDomainEvent<T>) => Promise<void>;

export class RabbitMQEventBus {
  private connection: amqp.ChannelModel | null = null;
  private channel: amqp.Channel | null = null;
  private logger: StructuredLogger;
  private url: string;
  private isConnecting = false;

  constructor(url: string, serviceName = 'event-bus') {
    this.url = url;
    this.logger = createLogger(serviceName);
  }

  public async connect(): Promise<void> {
    if (this.channel) return;
    if (this.isConnecting) return;

    this.isConnecting = true;
    try {
      this.logger.info(`Connecting to RabbitMQ at ${this.url.replace(/\/\/.*@/, '//***@')}...`);
      this.connection = await amqp.connect(this.url);
      this.channel = await this.connection.createChannel();

      // Assert main domain events topic exchange
      await this.channel.assertExchange(APIGUARD_EVENT_EXCHANGE, 'topic', {
        durable: true,
      });

      this.logger.info('Connected to RabbitMQ successfully. Exchange asserted.');

      this.connection.on('error', (err) => {
        this.logger.error('RabbitMQ connection error', err);
        this.channel = null;
        this.connection = null;
      });

      this.connection.on('close', () => {
        this.logger.warn('RabbitMQ connection closed');
        this.channel = null;
        this.connection = null;
      });
    } catch (error) {
      this.logger.error('Failed to connect to RabbitMQ', error);
      throw error;
    } finally {
      this.isConnecting = false;
    }
  }

  public async publish<T>(routingKey: string, event: BaseDomainEvent<T>): Promise<boolean> {
    if (!this.channel) {
      await this.connect();
    }

    if (!this.channel) {
      throw new Error('RabbitMQ channel is not available');
    }

    const payload = Buffer.from(JSON.stringify(event));
    const published = this.channel.publish(APIGUARD_EVENT_EXCHANGE, routingKey, payload, {
      persistent: true,
      contentType: 'application/json',
      messageId: event.eventId,
      timestamp: Date.now(),
      correlationId: event.correlationId,
      headers: {
        eventType: event.eventType,
      },
    });

    this.logger.info(`Published event: ${event.eventType} with routing key: ${routingKey}`, {
      eventId: event.eventId,
      correlationId: event.correlationId,
    });

    return published;
  }

  public async subscribe<T>(
    queueName: string,
    routingPattern: string,
    handler: EventHandler<T>
  ): Promise<void> {
    if (!this.channel) {
      await this.connect();
    }

    if (!this.channel) {
      throw new Error('RabbitMQ channel is not available');
    }

    // Assert durable queue
    await this.channel.assertQueue(queueName, {
      durable: true,
    });

    // Bind queue to topic exchange with routing pattern
    await this.channel.bindQueue(queueName, APIGUARD_EVENT_EXCHANGE, routingPattern);

    // Consume messages with manual acknowledgment and dead-letter safety
    await this.channel.consume(
      queueName,
      async (msg) => {
        if (!msg) return;

        try {
          const content = JSON.parse(msg.content.toString()) as BaseDomainEvent<T>;
          this.logger.info(`Received event: ${content.eventType} on queue: ${queueName}`, {
            eventId: content.eventId,
            correlationId: content.correlationId,
          });

          await handler(content);
          this.channel?.ack(msg);
        } catch (error) {
          this.logger.error(`Error processing message from queue: ${queueName}`, error, {
            messageId: msg.properties.messageId,
          });
          // Reject and do not requeue to avoid poison message loops if corrupted
          this.channel?.nack(msg, false, false);
        }
      },
      { noAck: false }
    );

    this.logger.info(`Subscribed queue: ${queueName} to pattern: ${routingPattern}`);
  }

  public async close(): Promise<void> {
    try {
      if (this.channel) await this.channel.close();
      if (this.connection) await this.connection.close();
      this.logger.info('RabbitMQ connection closed gracefully');
    } catch (err) {
      this.logger.error('Error closing RabbitMQ connection', err);
    }
  }
}

export function createEventBus(url: string, serviceName = 'event-bus'): RabbitMQEventBus {
  return new RabbitMQEventBus(url, serviceName);
}
