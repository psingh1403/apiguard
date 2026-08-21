import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { ApiDefinitionDto, CreateApiDto, UpdateApiDto, ApiStatus } from '@apiguard/shared-types';

@Injectable()
export class ApiRepository {
  constructor(private readonly db: DatabaseService) {}

  private mapRowToDto(row: any): ApiDefinitionDto {
    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      description: row.description,
      serviceId: row.service_id,
      serviceName: row.service_name,
      basePath: row.base_path,
      upstreamUrl: row.upstream_url,
      version: row.version,
      status: row.status,
      authenticationRequired: row.authentication_required,
      rateLimitEnabled: row.rate_limit_enabled,
      rateLimitPolicyId: row.rate_limit_policy_id,
      openApiUrl: row.open_api_url,
      healthCheckUrl: row.health_check_url,
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString(),
    };
  }

  async findAll(options?: {
    serviceId?: string;
    status?: ApiStatus;
    version?: string;
    search?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ items: ApiDefinitionDto[]; total: number }> {
    let sql = `
      SELECT a.*, s.name as service_name
      FROM apis a
      LEFT JOIN services s ON a.service_id = s.id
    `;
    let countSql = 'SELECT COUNT(*) FROM apis a';
    const params: any[] = [];
    const conditions: string[] = [];

    if (options?.serviceId) {
      params.push(options.serviceId);
      conditions.push(`a.service_id = $${params.length}`);
    }
    if (options?.status) {
      params.push(options.status);
      conditions.push(`a.status = $${params.length}`);
    }
    if (options?.version) {
      params.push(options.version);
      conditions.push(`a.version = $${params.length}`);
    }
    if (options?.search) {
      params.push(`%${options.search.toLowerCase()}%`);
      conditions.push(
        `(LOWER(a.name) LIKE $${params.length} OR LOWER(a.slug) LIKE $${params.length} OR LOWER(a.base_path) LIKE $${params.length})`
      );
    }

    if (conditions.length > 0) {
      const whereClause = ` WHERE ${conditions.join(' AND ')}`;
      sql += whereClause;
      countSql += whereClause;
    }

    sql += ' ORDER BY a.name ASC';

    const limit = options?.limit || 50;
    const offset = options?.offset || 0;
    sql += ` LIMIT ${limit} OFFSET ${offset}`;

    const [itemsRes, countRes] = await Promise.all([
      this.db.query(sql, params),
      this.db.query(countSql, params),
    ]);

    return {
      items: itemsRes.rows.map((r) => this.mapRowToDto(r)),
      total: parseInt(countRes.rows[0].count, 10),
    };
  }

  async findById(id: string): Promise<ApiDefinitionDto | null> {
    const sql = `
      SELECT a.*, s.name as service_name
      FROM apis a
      LEFT JOIN services s ON a.service_id = s.id
      WHERE a.id = $1
    `;
    const res = await this.db.query(sql, [id]);
    if (res.rows.length === 0) return null;
    return this.mapRowToDto(res.rows[0]);
  }

  async findBySlug(slug: string): Promise<ApiDefinitionDto | null> {
    const sql = `
      SELECT a.*, s.name as service_name
      FROM apis a
      LEFT JOIN services s ON a.service_id = s.id
      WHERE a.slug = $1
    `;
    const res = await this.db.query(sql, [slug]);
    if (res.rows.length === 0) return null;
    return this.mapRowToDto(res.rows[0]);
  }

  async findByBasePath(basePath: string): Promise<ApiDefinitionDto | null> {
    const sql = `
      SELECT a.*, s.name as service_name
      FROM apis a
      LEFT JOIN services s ON a.service_id = s.id
      WHERE a.base_path = $1
    `;
    const res = await this.db.query(sql, [basePath]);
    if (res.rows.length === 0) return null;
    return this.mapRowToDto(res.rows[0]);
  }

  async create(data: CreateApiDto): Promise<ApiDefinitionDto> {
    const slug = data.slug || data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const sql = `
      INSERT INTO apis (name, slug, description, service_id, base_path, upstream_url, version, status, authentication_required, rate_limit_enabled, rate_limit_policy_id, open_api_url, health_check_url)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      RETURNING *
    `;
    const res = await this.db.query(sql, [
      data.name,
      slug,
      data.description || null,
      data.serviceId,
      data.basePath,
      data.upstreamUrl,
      data.version || 'v1',
      data.status || 'ACTIVE',
      data.authenticationRequired ?? true,
      data.rateLimitEnabled ?? true,
      data.rateLimitPolicyId || null,
      data.openApiUrl || null,
      data.healthCheckUrl || null,
    ]);

    // Also auto-create default version in api_versions
    await this.db.query(
      `INSERT INTO api_versions (api_id, version, status) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
      [res.rows[0].id, data.version || 'v1', data.status || 'ACTIVE']
    );

    return this.findById(res.rows[0].id) as Promise<ApiDefinitionDto>;
  }

  async update(id: string, data: UpdateApiDto): Promise<ApiDefinitionDto | null> {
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
    if (data.serviceId !== undefined) {
      params.push(data.serviceId);
      fields.push(`service_id = $${params.length}`);
    }
    if (data.basePath !== undefined) {
      params.push(data.basePath);
      fields.push(`base_path = $${params.length}`);
    }
    if (data.upstreamUrl !== undefined) {
      params.push(data.upstreamUrl);
      fields.push(`upstream_url = $${params.length}`);
    }
    if (data.version !== undefined) {
      params.push(data.version);
      fields.push(`version = $${params.length}`);
    }
    if (data.status !== undefined) {
      params.push(data.status);
      fields.push(`status = $${params.length}`);
    }
    if (data.authenticationRequired !== undefined) {
      params.push(data.authenticationRequired);
      fields.push(`authentication_required = $${params.length}`);
    }
    if (data.rateLimitEnabled !== undefined) {
      params.push(data.rateLimitEnabled);
      fields.push(`rate_limit_enabled = $${params.length}`);
    }
    if (data.rateLimitPolicyId !== undefined) {
      params.push(data.rateLimitPolicyId);
      fields.push(`rate_limit_policy_id = $${params.length}`);
    }
    if (data.openApiUrl !== undefined) {
      params.push(data.openApiUrl);
      fields.push(`open_api_url = $${params.length}`);
    }
    if (data.healthCheckUrl !== undefined) {
      params.push(data.healthCheckUrl);
      fields.push(`health_check_url = $${params.length}`);
    }

    if (fields.length === 0) return this.findById(id);

    const sql = `UPDATE apis SET ${fields.join(', ')} WHERE id = $1 RETURNING *`;
    const res = await this.db.query(sql, params);
    if (res.rows.length === 0) return null;
    return this.findById(id);
  }

  async delete(id: string): Promise<boolean> {
    const res = await this.db.query('DELETE FROM apis WHERE id = $1', [id]);
    return (res.rowCount ?? 0) > 0;
  }
}
