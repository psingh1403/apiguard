import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ServiceRegistryService } from './service-registry.service';
import { ServiceRepository } from '../repositories/service.repository';
import { createLogger, StructuredLogger } from '@apiguard/shared-logger';

@Injectable()
export class HealthProbeSchedulerService implements OnModuleInit, OnModuleDestroy {
  private logger: StructuredLogger;
  private intervalTimer: NodeJS.Timeout | null = null;
  private isProbing = false;
  private probeIntervalMs = 30000; // 30 seconds

  constructor(
    private readonly serviceRegistry: ServiceRegistryService,
    private readonly serviceRepo: ServiceRepository
  ) {
    this.logger = createLogger('health-probe-scheduler');
    const customInterval = process.env.HEALTH_PROBE_INTERVAL_MS;
    if (customInterval && !isNaN(Number(customInterval))) {
      this.probeIntervalMs = Math.max(5000, Number(customInterval));
    }
  }

  onModuleInit() {
    this.logger.info(`Starting automated service health probe scheduler (Interval: ${this.probeIntervalMs}ms)`);
    // Run initial probe after a brief warmup delay (5s) so downstream services can finish booting
    setTimeout(() => {
      this.probeAllServices().catch((err) =>
        this.logger.error('Error during initial health probe cycle', err)
      );
    }, 5000);

    this.intervalTimer = setInterval(() => {
      this.probeAllServices().catch((err) =>
        this.logger.error('Error during periodic health probe cycle', err)
      );
    }, this.probeIntervalMs);
  }

  onModuleDestroy() {
    if (this.intervalTimer) {
      clearInterval(this.intervalTimer);
      this.intervalTimer = null;
      this.logger.info('Stopped automated health probe scheduler');
    }
  }

  async probeAllServices(): Promise<void> {
    if (this.isProbing) {
      this.logger.debug('Skipping health probe cycle: previous cycle still in progress');
      return;
    }

    this.isProbing = true;
    try {
      const services = await this.serviceRepo.findAll();
      if (!services || services.length === 0) {
        return;
      }

      this.logger.debug(`Probing health for ${services.length} registered services`);

      const probePromises = services.map(async (svc) => {
        try {
          return await this.serviceRegistry.checkServiceHealth(svc.id);
        } catch (err: any) {
          this.logger.warn(`Failed to execute health check on service ${svc.name}: ${err.message}`);
          return null;
        }
      });

      await Promise.allSettled(probePromises);
    } catch (error: any) {
      this.logger.error('Fatal error during service health probe run', error);
    } finally {
      this.isProbing = false;
    }
  }
}
