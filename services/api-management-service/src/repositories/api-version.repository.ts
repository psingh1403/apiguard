import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { ApiVersionDto, CreateApiVersionDto, UpdateApiVersionDto } from '@apiguard/shared-types';

@Injectable()
export class ApiVersionRepository {
  constructor(private readonly db: DatabaseService) {}

  private mapRowToDto(row: any): ApiVersionDto {
    return {
      id: row.id,
      apiId: row.api_id,
      version: row.version,
      status: row.status,
      releaseDate: row.release_date ? row.release_date.toISOString() : null,
      deprecatedAt: row.deprecated_at ? row.deprecated_at.toISOString() : null,
      sunsetDate: row.sunset_date ? row.sunset_date.toISOString() : null,
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString(),
    };
  }

  async findByApiId(apiId: string): Promise<ApiVersionDto[]> {
    const res = await this.db.query(
      'SELECT * FROM api_versions WHERE api_id = $1 ORDER BY created_at DESC',
      [apiId]
    );
    return res.rows.map((r) => this.mapRowToDto(r));
  }

  async findByApiIdAndVersion(apiId: string, version: string): Promise<ApiVersionDto | null> {
    const res = await this.db.query(
      'SELECT * FROM api_versions WHERE api_id = $1 AND version = $2',
      [apiId, version]
    );
    if (res.rows.length === 0) return null;
    return this.mapRowToDto(res.rows[0]);
  }

  async create(apiId: string, data: CreateApiVersionDto): Promise<ApiVersionDto> {
    const sql = `
      INSERT INTO api_versions (api_id, version, status, release_date, deprecated_at, sunset_date)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `;
    const res = await this.db.query(sql, [
      apiId,
      data.version,
      data.status || 'ACTIVE',
      data.releaseDate ? new Date(data.releaseDate) : new Date(),
      data.deprecatedAt ? new Date(data.deprecatedAt) : null,
      data.sunsetDate ? new Date(data.sunsetDate) : null,
    ]);

    return this.mapRowToDto(res.rows[0]);
  }

  async update(
    apiId: string,
    version: string,
    data: UpdateApiVersionDto
  ): Promise<ApiVersionDto | null> {
    const fields: string[] = [];
    const params: any[] = [apiId, version];

    if (data.status !== undefined) {
      params.push(data.status);
      fields.push(`status = $${params.length}`);
    }
    if (data.releaseDate !== undefined) {
      params.push(data.releaseDate ? new Date(data.releaseDate) : null);
      fields.push(`release_date = $${params.length}`);
    }
    if (data.deprecatedAt !== undefined) {
      params.push(data.deprecatedAt ? new Date(data.deprecatedAt) : null);
      fields.push(`deprecated_at = $${params.length}`);
    }
    if (data.sunsetDate !== undefined) {
      params.push(data.sunsetDate ? new Date(data.sunsetDate) : null);
      fields.push(`sunset_date = $${params.length}`);
    }

    if (fields.length === 0) return this.findByApiIdAndVersion(apiId, version);

    const sql = `UPDATE api_versions SET ${fields.join(', ')} WHERE api_id = $1 AND version = $2 RETURNING *`;
    const res = await this.db.query(sql, params);
    if (res.rows.length === 0) return null;
    return this.mapRowToDto(res.rows[0]);
  }

  async delete(apiId: string, version: string): Promise<boolean> {
    const res = await this.db.query(
      'DELETE FROM api_versions WHERE api_id = $1 AND version = $2',
      [apiId, version]
    );
    return (res.rowCount ?? 0) > 0;
  }
}
