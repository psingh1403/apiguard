import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { ApiVersionRepository } from '../repositories/api-version.repository';
import { ApiRepository } from '../repositories/api.repository';
import { ApiVersionDto, CreateApiVersionDto, UpdateApiVersionDto, ApiVersionStatus } from '@apiguard/shared-types';

@Injectable()
export class ApiVersionService {
  constructor(
    private readonly versionRepo: ApiVersionRepository,
    private readonly apiRepo: ApiRepository
  ) {}

  async getVersions(apiId: string): Promise<ApiVersionDto[]> {
    await this.verifyApiExists(apiId);
    return this.versionRepo.findByApiId(apiId);
  }

  async getVersion(apiId: string, version: string): Promise<ApiVersionDto> {
    await this.verifyApiExists(apiId);
    const ver = await this.versionRepo.findByApiIdAndVersion(apiId, version);
    if (!ver) {
      throw new NotFoundException(`Version '${version}' for API ID ${apiId} not found`);
    }
    return ver;
  }

  async createVersion(apiId: string, data: CreateApiVersionDto): Promise<ApiVersionDto> {
    await this.verifyApiExists(apiId);

    const existing = await this.versionRepo.findByApiIdAndVersion(apiId, data.version);
    if (existing) {
      throw new ConflictException(`Version '${data.version}' already exists for API ID ${apiId}`);
    }

    return this.versionRepo.create(apiId, data);
  }

  async updateVersion(
    apiId: string,
    version: string,
    data: UpdateApiVersionDto
  ): Promise<ApiVersionDto> {
    const current = await this.getVersion(apiId, version);

    // Validate lifecycle transitions
    if (data.status) {
      this.validateStatusTransition(current.status, data.status);
    }

    const updated = await this.versionRepo.update(apiId, version, data);
    if (!updated) {
      throw new NotFoundException(`Version '${version}' for API ID ${apiId} not found`);
    }
    return updated;
  }

  async deleteVersion(apiId: string, version: string): Promise<void> {
    const current = await this.getVersion(apiId, version);
    if (current.status === 'ACTIVE') {
      const allVersions = await this.versionRepo.findByApiId(apiId);
      if (allVersions.length <= 1) {
        throw new BadRequestException('Cannot delete the only active version of an API');
      }
    }

    await this.versionRepo.delete(apiId, version);
  }

  private validateStatusTransition(current: ApiVersionStatus, next: ApiVersionStatus): void {
    if (current === next) return;

    if (current === 'SUNSET' && next === 'ACTIVE') {
      throw new BadRequestException('Cannot reactivate a sunset version');
    }
  }

  private async verifyApiExists(apiId: string): Promise<void> {
    const api = await this.apiRepo.findById(apiId);
    if (!api) {
      throw new NotFoundException(`API with ID ${apiId} not found`);
    }
  }
}
