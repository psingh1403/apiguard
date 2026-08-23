import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import {
  UserDto,
  UserStatus,
  AdminUserQueryDto,
  PaginatedUsersDto,
  UserStatsDto,
  AdminUserDetailDto,
} from '@apiguard/shared-types';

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
  requested_role?: string | null;
  locked_until?: Date | null;
  created_at: Date;
  updated_at: Date;
  roles?: string[];
}

@Injectable()
export class UserRepository {
  constructor(private readonly db: DatabaseService) {}

  private mapRowToUserDto(row: any): UserDto {
    return {
      id: row.id,
      firstName: row.first_name,
      lastName: row.last_name,
      email: row.email,
      phone: row.phone,
      avatarUrl: row.avatar_url,
      status: row.status,
      emailVerified: row.email_verified,
      roles: row.roles || (row.role ? [row.role] : ['user']),
      requestedRole: row.requested_role || null,
      lockedUntil: row.locked_until ? new Date(row.locked_until).toISOString() : null,
      createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : new Date(row.created_at).toISOString(),
      updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : new Date(row.updated_at).toISOString(),
    };
  }

  async findByEmail(email: string): Promise<UserEntity | null> {
    const userRes = await this.db.query<UserEntity>(
      'SELECT * FROM users WHERE LOWER(email) = LOWER($1)',
      [email.trim()]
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
             u.requested_role, u.locked_until, u.created_at, u.updated_at,
             COALESCE(ARRAY_AGG(r.name) FILTER (WHERE r.name IS NOT NULL), '{}') as roles
      FROM users u
      LEFT JOIN user_roles ur ON ur.user_id = u.id
      LEFT JOIN roles r ON r.id = ur.role_id
      GROUP BY u.id
      ORDER BY u.created_at DESC
      LIMIT $1 OFFSET $2
    `;
    const res = await this.db.query(query, [limit, offset]);
    return res.rows.map((row) => this.mapRowToUserDto(row));
  }

  async findPaginated(query: AdminUserQueryDto): Promise<PaginatedUsersDto> {
    const conditions: string[] = [];
    const params: any[] = [];
    let idx = 1;

    if (query.search && query.search.trim() !== '') {
      const s = `%${query.search.trim().toLowerCase()}%`;
      conditions.push(`(LOWER(u.first_name) LIKE $${idx} OR LOWER(u.last_name) LIKE $${idx} OR LOWER(u.email) LIKE $${idx})`);
      params.push(s);
      idx++;
    }

    if (query.status && query.status !== 'all') {
      conditions.push(`u.status = $${idx}`);
      params.push(query.status);
      idx++;
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // Count query
    let countSql = `
      SELECT COUNT(DISTINCT u.id) as total
      FROM users u
      LEFT JOIN user_roles ur ON ur.user_id = u.id
      LEFT JOIN roles r ON r.id = ur.role_id
      ${whereClause}
    `;

    if (query.role && query.role !== 'all') {
      const roleCondition = `r.name = $${idx}`;
      params.push(query.role);
      idx++;
      countSql = `
        SELECT COUNT(DISTINCT u.id) as total
        FROM users u
        INNER JOIN user_roles ur ON ur.user_id = u.id
        INNER JOIN roles r ON r.id = ur.role_id
        ${whereClause ? `${whereClause} AND ${roleCondition}` : `WHERE ${roleCondition}`}
      `;
    }

    const countRes = await this.db.query(countSql, params);
    const total = parseInt(countRes.rows[0]?.total || '0', 10);

    // Sort column mapping
    const sortColMap: Record<string, string> = {
      createdAt: 'u.created_at',
      email: 'u.email',
      firstName: 'u.first_name',
      lastName: 'u.last_name',
      status: 'u.status',
    };
    const sortBy = sortColMap[query.sortBy || 'createdAt'] || 'u.created_at';
    const sortOrder = query.sortOrder?.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    const limit = query.limit && query.limit > 0 ? query.limit : 50;
    const offset = query.offset && query.offset >= 0 ? query.offset : 0;

    let dataSql = `
      SELECT u.id, u.first_name, u.last_name, u.email, u.phone, u.avatar_url, u.status, u.email_verified,
             u.requested_role, u.locked_until, u.created_at, u.updated_at,
             COALESCE(ARRAY_AGG(r.name) FILTER (WHERE r.name IS NOT NULL), '{}') as roles
      FROM users u
      LEFT JOIN user_roles ur ON ur.user_id = u.id
      LEFT JOIN roles r ON r.id = ur.role_id
      ${whereClause}
      GROUP BY u.id
    `;

    if (query.role && query.role !== 'all') {
      dataSql += ` HAVING $${idx - 1} = ANY(ARRAY_AGG(r.name))`;
    }

    dataSql += ` ORDER BY ${sortBy} ${sortOrder} LIMIT $${idx} OFFSET $${idx + 1}`;
    params.push(limit, offset);

    const dataRes = await this.db.query(dataSql, params);
    const items = dataRes.rows.map((row) => this.mapRowToUserDto(row));

    return {
      items,
      total,
      limit,
      offset,
    };
  }

  async getUserStats(): Promise<UserStatsDto> {
    const statsRes = await this.db.query(`
      SELECT 
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE status = 'active') as active,
        COUNT(*) FILTER (WHERE status = 'pending') as pending,
        COUNT(*) FILTER (WHERE status = 'locked') as locked,
        COUNT(*) FILTER (WHERE status = 'suspended') as suspended,
        COUNT(*) FILTER (WHERE status IN ('inactive', 'deactivated')) as inactive
      FROM users
    `);

    const row = statsRes.rows[0] || {};

    const rolesRes = await this.db.query(`
      SELECT r.name, COUNT(ur.user_id) as count
      FROM roles r
      LEFT JOIN user_roles ur ON ur.role_id = r.id
      GROUP BY r.name
    `);

    const roleDistribution: Record<string, number> = {};
    for (const r of rolesRes.rows) {
      roleDistribution[r.name] = parseInt(r.count || '0', 10);
    }

    return {
      totalUsers: parseInt(row.total || '0', 10),
      activeUsers: parseInt(row.active || '0', 10),
      pendingUsers: parseInt(row.pending || '0', 10),
      lockedUsers: parseInt(row.locked || '0', 10),
      suspendedUsers: parseInt(row.suspended || '0', 10),
      inactiveUsers: parseInt(row.inactive || '0', 10),
      roleDistribution,
    };
  }

  async getUserDetail(userId: string): Promise<AdminUserDetailDto | null> {
    const user = await this.findById(userId);
    if (!user) return null;

    const userDto = this.mapRowToUserDto(user);

    // Active session count
    const sessionsRes = await this.db.query(
      'SELECT COUNT(*) as count FROM refresh_tokens WHERE user_id = $1 AND revoked_at IS NULL AND expires_at > CURRENT_TIMESTAMP',
      [userId]
    );
    const sessionsCount = parseInt(sessionsRes.rows[0]?.count || '0', 10);

    // Recent login attempts
    const attemptsRes = await this.db.query(
      `SELECT id, user_id, email, ip_address, success, attempted_at
       FROM login_attempts
       WHERE user_id = $1 OR email = $2
       ORDER BY attempted_at DESC
       LIMIT 10`,
      [userId, user.email]
    );
    const recentLoginAttempts = attemptsRes.rows.map((r) => ({
      id: r.id,
      userId: r.user_id,
      email: r.email,
      ipAddress: r.ip_address,
      success: r.success,
      attemptedAt: r.attempted_at instanceof Date ? r.attempted_at.toISOString() : new Date(r.attempted_at).toISOString(),
    }));

    // Recent activity
    const activityRes = await this.db.query(
      `SELECT id, user_id, event_type, description, ip_address, user_agent, metadata, created_at
       FROM user_activity_logs
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 15`,
      [userId]
    );
    const recentActivity = activityRes.rows.map((r) => ({
      id: r.id,
      userId: r.user_id,
      eventType: r.event_type,
      description: r.description,
      ipAddress: r.ip_address,
      userAgent: r.user_agent,
      metadata: r.metadata,
      createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : new Date(r.created_at).toISOString(),
    }));

    return {
      ...userDto,
      sessionsCount,
      recentLoginAttempts,
      recentActivity,
    };
  }

  async create(data: {
    firstName: string;
    lastName: string;
    email: string;
    passwordHash: string;
    phone?: string;
    avatarUrl?: string;
    status?: UserStatus;
    requestedRole?: string;
    emailVerified?: boolean;
    roles?: string[];
  }): Promise<UserEntity> {
    const status = data.status || 'pending';
    const emailVerified = data.emailVerified ?? false;
    const requestedRole = data.requestedRole || 'user';

    const insertUserSql = `
      INSERT INTO users (first_name, last_name, email, password_hash, phone, avatar_url, status, email_verified, requested_role)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *
    `;
    const userRes = await this.db.query<UserEntity>(insertUserSql, [
      data.firstName,
      data.lastName,
      data.email.toLowerCase().trim(),
      data.passwordHash,
      data.phone ?? null,
      data.avatarUrl ?? null,
      status,
      emailVerified,
      requestedRole,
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
    data: {
      firstName?: string;
      lastName?: string;
      phone?: string | null;
      avatarUrl?: string | null;
      status?: UserStatus;
      requestedRole?: string | null;
      lockedUntil?: Date | null;
      emailVerified?: boolean;
    }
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
    if (data.requestedRole !== undefined) {
      fields.push(`requested_role = $${idx++}`);
      values.push(data.requestedRole);
    }
    if (data.lockedUntil !== undefined) {
      fields.push(`locked_until = $${idx++}`);
      values.push(data.lockedUntil);
    }
    if (data.emailVerified !== undefined) {
      fields.push(`email_verified = $${idx++}`);
      values.push(data.emailVerified);
    }

    if (fields.length === 0) return this.findById(id);

    values.push(id);
    const sql = `UPDATE users SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = $${idx} RETURNING *`;
    const res = await this.db.query<UserEntity>(sql, values);
    if (res.rows.length === 0) return null;
    return this.findById(id);
  }

  async updateUserRoles(userId: string, roles: string[]): Promise<string[]> {
    // Delete existing roles
    await this.db.query('DELETE FROM user_roles WHERE user_id = $1', [userId]);

    const assigned: string[] = [];
    for (const roleName of roles) {
      const roleRes = await this.db.query<{ id: string }>(
        'SELECT id FROM roles WHERE name = $1',
        [roleName]
      );
      if (roleRes.rows.length > 0) {
        await this.db.query(
          'INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
          [userId, roleRes.rows[0].id]
        );
        assigned.push(roleName);
      }
    }
    return assigned;
  }

  async recordLoginAttempt(
    userId: string | null,
    email: string,
    ipAddress: string,
    success: boolean
  ): Promise<void> {
    await this.db.query(
      'INSERT INTO login_attempts (user_id, email, ip_address, success) VALUES ($1, $2, $3, $4)',
      [userId, email.toLowerCase().trim(), ipAddress, success]
    );
  }

  async getRecentFailedAttempts(email: string, windowMinutes = 15): Promise<number> {
    const res = await this.db.query<{ count: string }>(
      `SELECT COUNT(*) as count 
       FROM login_attempts 
       WHERE LOWER(email) = LOWER($1) 
         AND success = false 
         AND attempted_at >= NOW() - ($2 || ' minutes')::INTERVAL`,
      [email.trim(), windowMinutes.toString()]
    );
    return parseInt(res.rows[0]?.count || '0', 10);
  }

  async setLockout(userId: string, lockedUntil: Date): Promise<void> {
    await this.db.query(
      `UPDATE users 
       SET status = 'locked', locked_until = $1, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $2`,
      [lockedUntil, userId]
    );
  }

  async clearLockout(userId: string): Promise<void> {
    await this.db.query(
      `UPDATE users 
       SET status = 'active', locked_until = NULL, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $1`,
      [userId]
    );
  }

  async saveRefreshToken(
    userId: string,
    tokenHash: string,
    expiresAt: Date,
    userAgent?: string,
    ipAddress?: string
  ): Promise<void> {
    await this.db.query(
      `INSERT INTO refresh_tokens (user_id, token_hash, expires_at, user_agent, ip_address, last_active_at) 
       VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP)`,
      [userId, tokenHash, expiresAt, userAgent ?? null, ipAddress ?? null]
    );
  }

  async findRefreshToken(tokenHash: string): Promise<{
    id: string;
    user_id: string;
    expires_at: Date;
    revoked_at: Date | null;
    user_agent?: string | null;
    ip_address?: string | null;
  } | null> {
    const res = await this.db.query(
      'SELECT id, user_id, expires_at, revoked_at, user_agent, ip_address FROM refresh_tokens WHERE token_hash = $1',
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

  async revokeAllUserRefreshTokens(userId: string): Promise<number> {
    const res = await this.db.query(
      'UPDATE refresh_tokens SET revoked_at = CURRENT_TIMESTAMP WHERE user_id = $1 AND revoked_at IS NULL',
      [userId]
    );
    return res.rowCount ?? 0;
  }

  async savePasswordResetToken(userId: string, tokenHash: string, expiresAt: Date): Promise<void> {
    await this.db.query(
      'INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
      [userId, tokenHash, expiresAt]
    );
  }

  async findPasswordResetToken(tokenHash: string): Promise<{ id: string; user_id: string; expires_at: Date; used_at: Date | null } | null> {
    const res = await this.db.query(
      'SELECT id, user_id, expires_at, used_at FROM password_reset_tokens WHERE token_hash = $1',
      [tokenHash]
    );
    return res.rows[0] ?? null;
  }

  async markPasswordResetTokenUsed(tokenId: string): Promise<void> {
    await this.db.query(
      'UPDATE password_reset_tokens SET used_at = CURRENT_TIMESTAMP WHERE id = $1',
      [tokenId]
    );
  }
}
