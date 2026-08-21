import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { UserDto, UserStatus } from '@apiguard/shared-types';

export interface UserEntity {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  password_hash: string;
  phone: string | null;
  avatar_url: string | null;
  status: UserStatus;
  email_verified: boolean;
  created_at: Date;
  updated_at: Date;
  roles?: string[];
}

@Injectable()
export class UserRepository {
  constructor(private readonly db: DatabaseService) {}

  async findByEmail(email: string): Promise<UserEntity | null> {
    const userRes = await this.db.query<UserEntity>(
      'SELECT * FROM users WHERE email = $1',
      [email.toLowerCase().trim()]
    );
    if (userRes.rows.length === 0) return null;

    const user = userRes.rows[0];
    const rolesRes = await this.db.query<{ name: string }>(
      `SELECT r.name FROM roles r
       INNER JOIN user_roles ur ON ur.role_id = r.id
       WHERE ur.user_id = $1`,
      [user.id]
    );

    user.roles = rolesRes.rows.map((r) => r.name);
    return user;
  }

  async findById(id: string): Promise<UserEntity | null> {
    const userRes = await this.db.query<UserEntity>(
      'SELECT * FROM users WHERE id = $1',
      [id]
    );
    if (userRes.rows.length === 0) return null;

    const user = userRes.rows[0];
    const rolesRes = await this.db.query<{ name: string }>(
      `SELECT r.name FROM roles r
       INNER JOIN user_roles ur ON ur.role_id = r.id
       WHERE ur.user_id = $1`,
      [user.id]
    );

    user.roles = rolesRes.rows.map((r) => r.name);
    return user;
  }

  async findAll(limit = 50, offset = 0): Promise<UserDto[]> {
    const query = `
      SELECT u.id, u.first_name, u.last_name, u.email, u.phone, u.avatar_url, u.status, u.email_verified,
             u.created_at, u.updated_at,
             COALESCE(ARRAY_AGG(r.name) FILTER (WHERE r.name IS NOT NULL), '{}') as roles
      FROM users u
      LEFT JOIN user_roles ur ON ur.user_id = u.id
      LEFT JOIN roles r ON r.id = ur.role_id
      GROUP BY u.id
      ORDER BY u.created_at DESC
      LIMIT $1 OFFSET $2
    `;
    const res = await this.db.query(query, [limit, offset]);
    return res.rows.map((row) => ({
      id: row.id,
      firstName: row.first_name,
      lastName: row.last_name,
      email: row.email,
      phone: row.phone,
      avatarUrl: row.avatar_url,
      status: row.status,
      emailVerified: row.email_verified,
      roles: row.roles,
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString(),
    }));
  }

  async create(data: {
    firstName: string;
    lastName: string;
    email: string;
    passwordHash: string;
    phone?: string;
    avatarUrl?: string;
    roles?: string[];
  }): Promise<UserEntity> {
    const insertUserSql = `
      INSERT INTO users (first_name, last_name, email, password_hash, phone, avatar_url, status, email_verified)
      VALUES ($1, $2, $3, $4, $5, $6, 'active', false)
      RETURNING *
    `;
    const userRes = await this.db.query<UserEntity>(insertUserSql, [
      data.firstName,
      data.lastName,
      data.email.toLowerCase().trim(),
      data.passwordHash,
      data.phone ?? null,
      data.avatarUrl ?? null,
    ]);

    const user = userRes.rows[0];
    const rolesToAssign = data.roles && data.roles.length > 0 ? data.roles : ['user'];

    for (const roleName of rolesToAssign) {
      const roleRes = await this.db.query<{ id: string }>(
        'SELECT id FROM roles WHERE name = $1',
        [roleName]
      );
      if (roleRes.rows.length > 0) {
        await this.db.query(
          'INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
          [user.id, roleRes.rows[0].id]
        );
      }
    }

    user.roles = rolesToAssign;
    return user;
  }

  async update(
    id: string,
    data: { firstName?: string; lastName?: string; phone?: string | null; avatarUrl?: string | null; status?: UserStatus }
  ): Promise<UserEntity | null> {
    const fields: string[] = [];
    const values: any[] = [];
    let idx = 1;

    if (data.firstName !== undefined) {
      fields.push(`first_name = $${idx++}`);
      values.push(data.firstName);
    }
    if (data.lastName !== undefined) {
      fields.push(`last_name = $${idx++}`);
      values.push(data.lastName);
    }
    if (data.phone !== undefined) {
      fields.push(`phone = $${idx++}`);
      values.push(data.phone);
    }
    if (data.avatarUrl !== undefined) {
      fields.push(`avatar_url = $${idx++}`);
      values.push(data.avatarUrl);
    }
    if (data.status !== undefined) {
      fields.push(`status = $${idx++}`);
      values.push(data.status);
    }

    if (fields.length === 0) return this.findById(id);

    values.push(id);
    const sql = `UPDATE users SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`;
    const res = await this.db.query<UserEntity>(sql, values);
    if (res.rows.length === 0) return null;
    return this.findById(id);
  }

  async recordLoginAttempt(
    userId: string | null,
    email: string,
    ipAddress: string,
    success: boolean
  ): Promise<void> {
    await this.db.query(
      'INSERT INTO login_attempts (user_id, email, ip_address, success) VALUES ($1, $2, $3, $4)',
      [userId, email, ipAddress, success]
    );
  }

  async saveRefreshToken(userId: string, tokenHash: string, expiresAt: Date): Promise<void> {
    await this.db.query(
      'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
      [userId, tokenHash, expiresAt]
    );
  }

  async findRefreshToken(tokenHash: string): Promise<{ id: string; user_id: string; expires_at: Date; revoked_at: Date | null } | null> {
    const res = await this.db.query(
      'SELECT id, user_id, expires_at, revoked_at FROM refresh_tokens WHERE token_hash = $1',
      [tokenHash]
    );
    return res.rows[0] ?? null;
  }

  async revokeRefreshToken(tokenHash: string): Promise<void> {
    await this.db.query(
      'UPDATE refresh_tokens SET revoked_at = CURRENT_TIMESTAMP WHERE token_hash = $1',
      [tokenHash]
    );
  }
}
