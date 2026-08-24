import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { ApiKeyDto, ApiKeyStatus } from '@apiguard/shared-types';

@Injectable()
export class ApiKeyRepository {
  constructor(private readonly db: DatabaseService) {}

  private mapRowToDto(row: any): ApiKeyDto {
    return {
      id: row.id,
      name: row.name,
      prefix: row.prefix,
      userId: row.user_id,
      status: row.status,
      scopes: row.scopes || [],
      expiresAt: row.expires_at ? row.expires_at.toISOString() : null,
      lastUsedAt: row.last_used_at ? row.last_used_at.toISOString() : null,
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString(),
      revokedAt: row.revoked_at ? row.revoked_at.toISOString() : null,
    };
  }

  async findAll(userId?: string, status?: ApiKeyStatus, consumerId?: string): Promise<ApiKeyDto[]> {
    let sql = 'SELECT * FROM api_keys';
    const params: any[] = [];
    const conditions: string[] = [];

    if (userId) {
      params.push(userId);
      conditions.push(`user_id = $${params.length}`);
    }
    if (consumerId) {
      params.push(consumerId);
      conditions.push(`consumer_id = $${params.length}`);
    }
    if (status) {
      params.push(status);
      conditions.push(`status = $${params.length}`);
    }

    if (conditions.length > 0) {
      sql += ` WHERE ${conditions.join(' AND ')}`;
    }
    sql += ' ORDER BY created_at DESC';

    const res = await this.db.query(sql, params);
    return res.rows.map((r) => this.mapRowToDto(r));
  }

  async findByConsumerId(consumerId: string): Promise<ApiKeyDto[]> {
    return this.findAll(undefined, undefined, consumerId);
  }

  async findById(id: string): Promise<ApiKeyDto | null> {
    const res = await this.db.query('SELECT * FROM api_keys WHERE id = $1', [id]);
    if (res.rows.length === 0) return null;
    return this.mapRowToDto(res.rows[0]);
  }

  async findByKeyHash(keyHash: string): Promise<ApiKeyDto | null> {
    const res = await this.db.query('SELECT * FROM api_keys WHERE key_hash = $1', [keyHash]);
    if (res.rows.length === 0) return null;
    return this.mapRowToDto(res.rows[0]);
  }

  async create(data: {
    name: string;
    prefix: string;
    keyHash: string;
    userId?: string;
    consumerId?: string;
    scopes?: string[];
    expiresAt?: Date;
  }): Promise<ApiKeyDto> {
    const sql = `
      INSERT INTO api_keys (name, prefix, key_hash, user_id, consumer_id, status, scopes, expires_at)
      VALUES ($1, $2, $3, $4, $5, 'ACTIVE', $6, $7)
      RETURNING *
    `;
    const res = await this.db.query(sql, [
      data.name,
      data.prefix,
      data.keyHash,
      data.userId || null,
      data.consumerId || null,
      data.scopes || ['*'],
      data.expiresAt || null,
    ]);

    return this.mapRowToDto(res.rows[0]);
  }

  async recordUsage(id: string): Promise<void> {
    await this.db.query('UPDATE api_keys SET last_used_at = CURRENT_TIMESTAMP WHERE id = $1', [id]);
  }

  async revoke(id: string): Promise<ApiKeyDto | null> {
    const sql = `
      UPDATE api_keys
      SET status = 'REVOKED', revoked_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING *
    `;
    const res = await this.db.query(sql, [id]);
    if (res.rows.length === 0) return null;
    return this.mapRowToDto(res.rows[0]);
  }

  async updateKeyHash(id: string, prefix: string, keyHash: string, expiresAt?: Date): Promise<ApiKeyDto | null> {
    const sql = `
      UPDATE api_keys
      SET prefix = $1, key_hash = $2, expires_at = $3, status = 'ACTIVE', revoked_at = NULL, updated_at = CURRENT_TIMESTAMP
      WHERE id = $4
      RETURNING *
    `;
    const res = await this.db.query(sql, [prefix, keyHash, expiresAt || null, id]);
    if (res.rows.length === 0) return null;
    return this.mapRowToDto(res.rows[0]);
  }

  async delete(id: string): Promise<boolean> {
    const res = await this.db.query('DELETE FROM api_keys WHERE id = $1', [id]);
    return (res.rowCount ?? 0) > 0;
  }
}

