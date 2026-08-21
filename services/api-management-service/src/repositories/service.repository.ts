import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { ServiceDefinitionDto, CreateServiceDto, UpdateServiceDto, ServiceStatus } from '@apiguard/shared-types';

@Injectable()
export class ServiceRepository {
  constructor(private readonly db: DatabaseService) {}

  private mapRowToDto(row: any): ServiceDefinitionDto {
    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      description: row.description,
      host: row.host,
      port: row.port,
      protocol: row.protocol,
      baseUrl: row.base_url,
      version: row.version,
      environment: row.environment,
      status: row.status,
      healthCheckUrl: row.health_check_url,
      metricsUrl: row.metrics_url,
      openApiUrl: row.open_api_url,
      registeredAt: row.registered_at.toISOString(),
      updatedAt: row.updated_at.toISOString(),
    };
  }

  async findAll(status?: ServiceStatus, environment?: string): Promise<ServiceDefinitionDto[]> {
    let sql = 'SELECT * FROM services';
    const params: any[] = [];
    const conditions: string[] = [];

    if (status) {
      params.push(status);
      conditions.push(`status = $${params.length}`);
    }
    if (environment) {
      params.push(environment);
      conditions.push(`environment = $${params.length}`);
    }

    if (conditions.length > 0) {
      sql += ` WHERE ${conditions.join(' AND ')}`;
    }
    sql += ' ORDER BY name ASC';

    const res = await this.db.query(sql, params);
    return res.rows.map((r) => this.mapRowToDto(r));
  }

  async findById(id: string): Promise<ServiceDefinitionDto | null> {
    const res = await this.db.query('SELECT * FROM services WHERE id = $1', [id]);
    if (res.rows.length === 0) return null;
    return this.mapRowToDto(res.rows[0]);
  }

  async findBySlug(slug: string): Promise<ServiceDefinitionDto | null> {
    const res = await this.db.query('SELECT * FROM services WHERE slug = $1', [slug]);
    if (res.rows.length === 0) return null;
    return this.mapRowToDto(res.rows[0]);
  }

  async create(data: CreateServiceDto): Promise<ServiceDefinitionDto> {
    const slug = data.slug || data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const protocol = data.protocol || 'http';
    const baseUrl = data.baseUrl || `${protocol}://${data.host}:${data.port}`;
    const healthCheckUrl = data.healthCheckUrl || `${baseUrl}/health`;

    const sql = `
      INSERT INTO services (name, slug, description, host, port, protocol, base_url, version, environment, status, health_check_url, metrics_url, open_api_url)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'UP', $10, $11, $12)
      RETURNING *
    `;
    const res = await this.db.query(sql, [
      data.name,
      slug,
      data.description || null,
      data.host,
      data.port,
      protocol,
      baseUrl,
      data.version || '1.0.0',
      data.environment || 'development',
      healthCheckUrl,
      data.metricsUrl || `${baseUrl}/metrics`,
      data.openApiUrl || `${baseUrl}/openapi.json`,
    ]);

    return this.mapRowToDto(res.rows[0]);
  }

  async update(id: string, data: UpdateServiceDto): Promise<ServiceDefinitionDto | null> {
    const fields: string[] = [];
    const params: any[] = [id];

    if (data.name !== undefined) {
      params.push(data.name);
      fields.push(`name = $${params.length}`);
    }
    if (data.description !== undefined) {
      params.push(data.description);
      fields.push(`description = $${params.length}`);
    }
    if (data.host !== undefined) {
      params.push(data.host);
      fields.push(`host = $${params.length}`);
    }
    if (data.port !== undefined) {
      params.push(data.port);
      fields.push(`port = $${params.length}`);
    }
    if (data.protocol !== undefined) {
      params.push(data.protocol);
      fields.push(`protocol = $${params.length}`);
    }
    if (data.baseUrl !== undefined) {
      params.push(data.baseUrl);
      fields.push(`base_url = $${params.length}`);
    }
    if (data.version !== undefined) {
      params.push(data.version);
      fields.push(`version = $${params.length}`);
    }
    if (data.environment !== undefined) {
      params.push(data.environment);
      fields.push(`environment = $${params.length}`);
    }
    if (data.status !== undefined) {
      params.push(data.status);
      fields.push(`status = $${params.length}`);
    }
    if (data.healthCheckUrl !== undefined) {
      params.push(data.healthCheckUrl);
      fields.push(`health_check_url = $${params.length}`);
    }
    if (data.metricsUrl !== undefined) {
      params.push(data.metricsUrl);
      fields.push(`metrics_url = $${params.length}`);
    }
    if (data.openApiUrl !== undefined) {
      params.push(data.openApiUrl);
      fields.push(`open_api_url = $${params.length}`);
    }

    if (fields.length === 0) return this.findById(id);

    const sql = `UPDATE services SET ${fields.join(', ')} WHERE id = $1 RETURNING *`;
    const res = await this.db.query(sql, params);
    if (res.rows.length === 0) return null;
    return this.mapRowToDto(res.rows[0]);
  }

  async delete(id: string): Promise<boolean> {
    const res = await this.db.query('DELETE FROM services WHERE id = $1', [id]);
    return (res.rowCount ?? 0) > 0;
  }
}
