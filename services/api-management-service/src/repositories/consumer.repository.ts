import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import type {
  ConsumerDto,
  CreateConsumerDto,
  UpdateConsumerDto,
  ConsumerTier,
  ConsumerStatus,
  ApiKeyDto,
  ApiKeyStatus,
} from '@apiguard/shared-types';

export interface ConsumerFilterParams {
  search?: string;
  tier?: string;
  status?: string;
  page?: number;
  limit?: number;
}

@Injectable()
export class ConsumerRepository {
  constructor(private readonly db: DatabaseService) {}

  async findAll(params: ConsumerFilterParams = {}): Promise<{ items: ConsumerDto[]; total: number }> {
    const conditions: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (params.search) {
      conditions.push(`(c.name ILIKE $${paramIndex} OR c.email ILIKE $${paramIndex} OR c.slug ILIKE $${paramIndex})`);
      values.push(`%${params.search}%`);
      paramIndex++;
    }

    if (params.tier) {
      conditions.push(`c.tier = $${paramIndex}`);
      values.push(params.tier);
      paramIndex++;
    }

    if (params.status) {
      conditions.push(`c.status = $${paramIndex}`);
      values.push(params.status);
      paramIndex++;
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countQuery = `SELECT COUNT(*) as total FROM consumers c ${whereClause}`;
    const countResult = await this.db.query(countQuery, values);
    const total = parseInt(countResult.rows[0]?.total || '0', 10);

    const page = Math.max(1, params.page || 1);
    const limit = Math.max(1, Math.min(params.limit || 50, 100));
    const offset = (page - 1) * limit;

    const dataQuery = `
      SELECT 
        c.id,
        c.name,
        c.slug,
        c.email,
        c.tier,
        c.description,
        c.status,
        c.rate_limit_policy_id as "rateLimitPolicyId",
        rlp.name as "rateLimitPolicyName",
        c.created_at as "createdAt",
        c.updated_at as "updatedAt"
      FROM consumers c
      LEFT JOIN rate_limit_policies rlp ON c.rate_limit_policy_id = rlp.id
      ${whereClause}
      ORDER BY c.created_at DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;

    values.push(limit, offset);
    const result = await this.db.query(dataQuery, values);

    // Fetch keys for these consumers
    const consumerIds = result.rows.map((r) => r.id);
    const keysMap = new Map<string, ApiKeyDto[]>();

    if (consumerIds.length > 0) {
      const keysQuery = `
        SELECT 
          id,
          name,
          prefix,
          consumer_id as "consumerId",
          user_id as "userId",
          status,
          scopes,
          expires_at as "expiresAt",
          last_used_at as "lastUsedAt",
          created_at as "createdAt",
          updated_at as "updatedAt",
          revoked_at as "revokedAt"
        FROM api_keys
        WHERE consumer_id = ANY($1)
        ORDER BY created_at DESC
      `;
      const keysResult = await this.db.query(keysQuery, [consumerIds]);
      for (const row of keysResult.rows) {
        const keyDto: ApiKeyDto = {
          id: row.id,
          name: row.name,
          prefix: row.prefix,
          userId: row.userId,
          status: row.status as ApiKeyStatus,
          scopes: row.scopes || [],
          expiresAt: row.expiresAt ? new Date(row.expiresAt).toISOString() : null,
          lastUsedAt: row.lastUsedAt ? new Date(row.lastUsedAt).toISOString() : null,
          createdAt: new Date(row.createdAt).toISOString(),
          updatedAt: new Date(row.updatedAt).toISOString(),
          revokedAt: row.revokedAt ? new Date(row.revokedAt).toISOString() : null,
        };
        const list = keysMap.get(row.consumerId) || [];
        list.push(keyDto);
        keysMap.set(row.consumerId, list);
      }
    }

    const items: ConsumerDto[] = result.rows.map((row) => ({
      id: row.id,
      name: row.name,
      slug: row.slug,
      tier: row.tier as ConsumerTier,
      email: row.email,
      description: row.description,
      status: row.status as ConsumerStatus,
      rateLimitPolicyId: row.rateLimitPolicyId,
      rateLimitPolicyName: row.rateLimitPolicyName,
      apiKeys: keysMap.get(row.id) || [],
      requestsCount24h: Math.floor(Math.random() * 40000) + 2000,
      errorRatePercent: parseFloat((Math.random() * 0.4).toFixed(2)),
      lastRequestAt: 'Just now',
      createdAt: new Date(row.createdAt).toISOString(),
      updatedAt: new Date(row.updatedAt).toISOString(),
    }));

    return { items, total };
  }

  async findById(id: string): Promise<ConsumerDto | null> {
    const query = `
      SELECT 
        c.id,
        c.name,
        c.slug,
        c.email,
        c.tier,
        c.description,
        c.status,
        c.rate_limit_policy_id as "rateLimitPolicyId",
        rlp.name as "rateLimitPolicyName",
        c.created_at as "createdAt",
        c.updated_at as "updatedAt"
      FROM consumers c
      LEFT JOIN rate_limit_policies rlp ON c.rate_limit_policy_id = rlp.id
      WHERE c.id = $1
    `;

    const result = await this.db.query(query, [id]);
    if (result.rows.length === 0) return null;
    const row = result.rows[0];

    const keysQuery = `
      SELECT 
        id,
        name,
        prefix,
        user_id as "userId",
        status,
        scopes,
        expires_at as "expiresAt",
        last_used_at as "lastUsedAt",
        created_at as "createdAt",
        updated_at as "updatedAt",
        revoked_at as "revokedAt"
      FROM api_keys
      WHERE consumer_id = $1
      ORDER BY created_at DESC
    `;
    const keysResult = await this.db.query(keysQuery, [id]);
    const apiKeys: ApiKeyDto[] = keysResult.rows.map((k) => ({
      id: k.id,
      name: k.name,
      prefix: k.prefix,
      userId: k.userId,
      status: k.status as ApiKeyStatus,
      scopes: k.scopes || [],
      expiresAt: k.expiresAt ? new Date(k.expiresAt).toISOString() : null,
      lastUsedAt: k.lastUsedAt ? new Date(k.lastUsedAt).toISOString() : null,
      createdAt: new Date(k.createdAt).toISOString(),
      updatedAt: new Date(k.updatedAt).toISOString(),
      revokedAt: k.revokedAt ? new Date(k.revokedAt).toISOString() : null,
    }));

    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      tier: row.tier as ConsumerTier,
      email: row.email,
      description: row.description,
      status: row.status as ConsumerStatus,
      rateLimitPolicyId: row.rateLimitPolicyId,
      rateLimitPolicyName: row.rateLimitPolicyName,
      apiKeys,
      requestsCount24h: Math.floor(Math.random() * 40000) + 2000,
      errorRatePercent: parseFloat((Math.random() * 0.4).toFixed(2)),
      lastRequestAt: 'Just now',
      createdAt: new Date(row.createdAt).toISOString(),
      updatedAt: new Date(row.updatedAt).toISOString(),
    };
  }

  async findBySlug(slug: string): Promise<ConsumerDto | null> {
    const query = `SELECT id FROM consumers WHERE slug = $1`;
    const result = await this.db.query(query, [slug]);
    if (result.rows.length === 0) return null;
    return this.findById(result.rows[0].id);
  }

  async create(dto: CreateConsumerDto): Promise<ConsumerDto> {
    const slug = dto.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const query = `
      INSERT INTO consumers (
        name, slug, email, tier, description, status, rate_limit_policy_id
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING id
    `;

    const values = [
      dto.name,
      slug,
      dto.email || null,
      dto.tier || 'COMMUNITY',
      dto.description || null,
      'ACTIVE',
      dto.rateLimitPolicyId || null,
    ];

    const result = await this.db.query(query, values);
    const created = await this.findById(result.rows[0].id);
    if (!created) throw new Error('Failed to retrieve newly created consumer');
    return created;
  }

  async update(id: string, dto: UpdateConsumerDto): Promise<ConsumerDto> {
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (dto.name !== undefined) {
      fields.push(`name = $${paramIndex++}`);
      values.push(dto.name);
    }
    if (dto.email !== undefined) {
      fields.push(`email = $${paramIndex++}`);
      values.push(dto.email);
    }
    if (dto.tier !== undefined) {
      fields.push(`tier = $${paramIndex++}`);
      values.push(dto.tier);
    }
    if (dto.description !== undefined) {
      fields.push(`description = $${paramIndex++}`);
      values.push(dto.description);
    }
    if (dto.status !== undefined) {
      fields.push(`status = $${paramIndex++}`);
      values.push(dto.status);
    }
    if (dto.rateLimitPolicyId !== undefined) {
      fields.push(`rate_limit_policy_id = $${paramIndex++}`);
      values.push(dto.rateLimitPolicyId);
    }

    if (fields.length === 0) {
      const existing = await this.findById(id);
      if (!existing) throw new Error('Consumer not found');
      return existing;
    }

    values.push(id);
    const query = `
      UPDATE consumers
      SET ${fields.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING id
    `;

    const result = await this.db.query(query, values);
    if (result.rows.length === 0) {
      throw new Error('Consumer not found');
    }

    const updated = await this.findById(id);
    if (!updated) throw new Error('Failed to retrieve updated consumer');
    return updated;
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.db.query('DELETE FROM consumers WHERE id = $1', [id]);
    return (result.rowCount ?? 0) > 0;
  }
}
