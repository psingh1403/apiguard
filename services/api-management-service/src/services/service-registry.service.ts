import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { ServiceRepository } from '../repositories/service.repository';
import {
  ServiceDefinitionDto,
  CreateServiceDto,
  UpdateServiceDto,
  ServiceStatus,
  DependencyHealthDto,
} from '@apiguard/shared-types';
import axios from 'axios';
import { createLogger, StructuredLogger } from '@apiguard/shared-logger';

export interface ServiceHealthDiscoveryResult {
  serviceId: string;
  serviceName: string;
  status: ServiceStatus;
  latencyMs: number;
  checkedAt: string;
  dependencies?: Record<string, DependencyHealthDto>;
  error?: string;
}

@Injectable()
export class ServiceRegistryService {
  private logger: StructuredLogger;

  constructor(private readonly serviceRepo: ServiceRepository) {
    this.logger = createLogger('service-registry');
  }

  async getAllServices(status?: ServiceStatus, environment?: string): Promise<ServiceDefinitionDto[]> {
    return this.serviceRepo.findAll(status, environment);
  }

  async getServiceById(id: string): Promise<ServiceDefinitionDto> {
    const service = await this.serviceRepo.findById(id);
    if (!service) {
      throw new NotFoundException(`Service with ID ${id} not found`);
    }
    return service;
  }

  async createService(data: CreateServiceDto): Promise<ServiceDefinitionDto> {
    const slug = data.slug || data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const existing = await this.serviceRepo.findBySlug(slug);
    if (existing) {
      throw new ConflictException(`Service with slug '${slug}' already exists`);
    }
    const created = await this.serviceRepo.create(data);
    this.logger.info(`Service registered: ${created.name} (${created.slug})`, { serviceId: created.id });
    return created;
  }

  async updateService(id: string, data: UpdateServiceDto): Promise<ServiceDefinitionDto> {
    const updated = await this.serviceRepo.update(id, data);
    if (!updated) {
      throw new NotFoundException(`Service with ID ${id} not found`);
    }
    this.logger.info(`Service updated: ${updated.name}`, { serviceId: updated.id });
    return updated;
  }

  async deleteService(id: string): Promise<void> {
    const deleted = await this.serviceRepo.delete(id);
    if (!deleted) {
      throw new NotFoundException(`Service with ID ${id} not found`);
    }
    this.logger.info(`Service deleted: ${id}`);
  }

  async checkServiceHealth(id: string): Promise<ServiceHealthDiscoveryResult> {
    const service = await this.getServiceById(id);
    const start = Date.now();

    try {
      const response = await axios.get(service.healthCheckUrl, {
        timeout: 4000,
        validateStatus: () => true,
      });

      const latencyMs = Date.now() - start;
      const isUp = response.status >= 200 && response.status < 300;
      const status: ServiceStatus = isUp ? 'UP' : 'DOWN';

      // Update database status if changed
      if (service.status !== status) {
        await this.serviceRepo.update(id, { status });
        this.logger.warn(`Service ${service.name} status changed to ${status}`, { latencyMs });
      }

      return {
        serviceId: service.id,
        serviceName: service.name,
        status,
        latencyMs,
        checkedAt: new Date().toISOString(),
        dependencies: response.data?.dependencies || {},
      };
    } catch (error: any) {
      const latencyMs = Date.now() - start;
      await this.serviceRepo.update(id, { status: 'DOWN' });
      this.logger.error(`Health probe failed for ${service.name}`, error, { latencyMs });

      return {
        serviceId: service.id,
        serviceName: service.name,
        status: 'DOWN',
        latencyMs,
        checkedAt: new Date().toISOString(),
        error: error.message || 'Connection refused or timeout',
      };
    }
  }
}
