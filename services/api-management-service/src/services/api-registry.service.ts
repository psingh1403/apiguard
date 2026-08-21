import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { ApiRepository } from '../repositories/api.repository';
import { ServiceRepository } from '../repositories/service.repository';
import { ApiDefinitionDto, CreateApiDto, UpdateApiDto, ApiStatus } from '@apiguard/shared-types';
import axios from 'axios';

@Injectable()
export class ApiRegistryService {
  constructor(
    private readonly apiRepo: ApiRepository,
    private readonly serviceRepo: ServiceRepository
  ) {}

  async getAllApis(options?: {
    serviceId?: string;
    status?: ApiStatus;
    version?: string;
    search?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ items: ApiDefinitionDto[]; total: number }> {
    return this.apiRepo.findAll(options);
  }

  async getApiById(id: string): Promise<ApiDefinitionDto> {
    const api = await this.apiRepo.findById(id);
    if (!api) {
      throw new NotFoundException(`API with ID ${id} not found`);
    }
    return api;
  }

  async createApi(data: CreateApiDto): Promise<ApiDefinitionDto> {
    // Validate service exists
    const service = await this.serviceRepo.findById(data.serviceId);
    if (!service) {
      throw new BadRequestException(`Service with ID ${data.serviceId} does not exist`);
    }

    const slug = data.slug || data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const existing = await this.apiRepo.findBySlug(slug);
    if (existing) {
      throw new ConflictException(`API with slug '${slug}' already exists`);
    }

    // Default openApiUrl and healthCheckUrl from service if not provided
    const openApiUrl = data.openApiUrl || service.openApiUrl || `${service.baseUrl}/openapi.json`;
    const healthCheckUrl = data.healthCheckUrl || service.healthCheckUrl || `${service.baseUrl}/health`;

    return this.apiRepo.create({
      ...data,
      slug,
      openApiUrl,
      healthCheckUrl,
    });
  }

  async updateApi(id: string, data: UpdateApiDto): Promise<ApiDefinitionDto> {
    if (data.serviceId) {
      const service = await this.serviceRepo.findById(data.serviceId);
      if (!service) {
        throw new BadRequestException(`Service with ID ${data.serviceId} does not exist`);
      }
    }

    const updated = await this.apiRepo.update(id, data);
    if (!updated) {
      throw new NotFoundException(`API with ID ${id} not found`);
    }
    return updated;
  }

  async deleteApi(id: string): Promise<void> {
    const deleted = await this.apiRepo.delete(id);
    if (!deleted) {
      throw new NotFoundException(`API with ID ${id} not found`);
    }
  }

  async getApiOpenApiSpec(id: string): Promise<any> {
    const api = await this.getApiById(id);
    if (!api.openApiUrl) {
      throw new NotFoundException(`No OpenAPI URL registered for API ${api.name}`);
    }

    try {
      const res = await axios.get(api.openApiUrl, { timeout: 4000 });
      return res.data;
    } catch (error: any) {
      throw new BadRequestException(
        `Failed to fetch OpenAPI spec from ${api.openApiUrl}: ${error.message}`
      );
    }
  }
}
