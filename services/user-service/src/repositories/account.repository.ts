import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import {
  UserPreferencesDto,
  UpdateUserPreferencesDto,
  NotificationPreferencesDto,
  UpdateNotificationPreferencesDto,
  UserActivityEventDto,
  UserLoginAttemptDto,
  UserSessionDto,
} from '@apiguard/shared-types';

@Injectable()
export class AccountRepository {
  constructor(private readonly db: DatabaseService) {}

  async updatePassword(userId: string, newPasswordHash: string): Promise<void> {
    await this.db.query(
      'UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [newPasswordHash, userId]
    );
  }

  async getPreferences(userId: string): Promise<UserPreferencesDto> {
    const res = await this.db.query(
      'SELECT theme, language, timezone, updated_at FROM user_preferences WHERE user_id = $1',
      [userId]
    );

    if (res.rows.length === 0) {
      return {
        userId,
        theme: 'system',
        language: 'en',
        timezone: 'UTC',
        updatedAt: new Date().toISOString(),
      };
    }

    const row = res.rows[0];
    return {
      userId,
      theme: row.theme,
      language: row.language,
      timezone: row.timezone,
      updatedAt: row.updated_at.toISOString(),
    };
  }

  async upsertPreferences(
    userId: string,
    data: UpdateUserPreferencesDto
  ): Promise<UserPreferencesDto> {
    const current = await this.getPreferences(userId);
    const theme = data.theme ?? current.theme;
    const language = data.language ?? current.language;
    const timezone = data.timezone ?? current.timezone;

    const sql = `
      INSERT INTO user_preferences (user_id, theme, language, timezone, updated_at)
      VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
      ON CONFLICT (user_id) DO UPDATE SET
        theme = EXCLUDED.theme,
        language = EXCLUDED.language,
        timezone = EXCLUDED.timezone,
        updated_at = CURRENT_TIMESTAMP
      RETURNING *
    `;

    const res = await this.db.query(sql, [userId, theme, language, timezone]);
    const row = res.rows[0];

    return {
      userId,
      theme: row.theme,
      language: row.language,
      timezone: row.timezone,
      updatedAt: row.updated_at.toISOString(),
    };
  }

  async getNotificationPreferences(userId: string): Promise<NotificationPreferencesDto> {
    const res = await this.db.query(
      `SELECT security_new_login, security_failed_login, security_password_changed,
              security_new_session, security_account_suspended, platform_service_incidents,
              platform_maintenance, platform_product_updates, updated_at
       FROM notification_preferences WHERE user_id = $1`,
      [userId]
    );

    if (res.rows.length === 0) {
      return {
        userId,
        securityNewLogin: true,
        securityFailedLogin: true,
        securityPasswordChanged: true,
        securityNewSession: true,
        securityAccountSuspended: true,
        platformServiceIncidents: true,
        platformMaintenance: true,
        platformProductUpdates: false,
        updatedAt: new Date().toISOString(),
      };
    }

    const row = res.rows[0];
    return {
      userId,
      securityNewLogin: row.security_new_login,
      securityFailedLogin: row.security_failed_login,
      securityPasswordChanged: row.security_password_changed,
      securityNewSession: row.security_new_session,
      securityAccountSuspended: row.security_account_suspended,
      platformServiceIncidents: row.platform_service_incidents,
      platformMaintenance: row.platform_maintenance,
      platformProductUpdates: row.platform_product_updates,
      updatedAt: row.updated_at.toISOString(),
    };
  }

  async upsertNotificationPreferences(
    userId: string,
    data: UpdateNotificationPreferencesDto
  ): Promise<NotificationPreferencesDto> {
    const curr = await this.getNotificationPreferences(userId);

    const values = [
      userId,
      data.securityNewLogin ?? curr.securityNewLogin,
      data.securityFailedLogin ?? curr.securityFailedLogin,
      data.securityPasswordChanged ?? curr.securityPasswordChanged,
      data.securityNewSession ?? curr.securityNewSession,
      data.securityAccountSuspended ?? curr.securityAccountSuspended,
      data.platformServiceIncidents ?? curr.platformServiceIncidents,
      data.platformMaintenance ?? curr.platformMaintenance,
      data.platformProductUpdates ?? curr.platformProductUpdates,
    ];

    const sql = `
      INSERT INTO notification_preferences (
        user_id, security_new_login, security_failed_login, security_password_changed,
        security_new_session, security_account_suspended, platform_service_incidents,
        platform_maintenance, platform_product_updates, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, CURRENT_TIMESTAMP)
      ON CONFLICT (user_id) DO UPDATE SET
        security_new_login = EXCLUDED.security_new_login,
        security_failed_login = EXCLUDED.security_failed_login,
        security_password_changed = EXCLUDED.security_password_changed,
        security_new_session = EXCLUDED.security_new_session,
        security_account_suspended = EXCLUDED.security_account_suspended,
        platform_service_incidents = EXCLUDED.platform_service_incidents,
        platform_maintenance = EXCLUDED.platform_maintenance,
        platform_product_updates = EXCLUDED.platform_product_updates,
        updated_at = CURRENT_TIMESTAMP
      RETURNING *
    `;

    const res = await this.db.query(sql, values);
    const row = res.rows[0];

    return {
      userId,
      securityNewLogin: row.security_new_login,
      securityFailedLogin: row.security_failed_login,
      securityPasswordChanged: row.security_password_changed,
      securityNewSession: row.security_new_session,
      securityAccountSuspended: row.security_account_suspended,
      platformServiceIncidents: row.platform_service_incidents,
      platformMaintenance: row.platform_maintenance,
      platformProductUpdates: row.platform_product_updates,
      updatedAt: row.updated_at.toISOString(),
    };
  }

  async logActivity(
    userId: string,
    eventType: string,
    description: string,
    ipAddress?: string,
    userAgent?: string,
    metadata?: Record<string, any>
  ): Promise<void> {
    await this.db.query(
      `INSERT INTO user_activity_logs (user_id, event_type, description, ip_address, user_agent, metadata)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [userId, eventType, description, ipAddress ?? null, userAgent ?? null, JSON.stringify(metadata ?? {})]
    );
  }

  async getActivityLogs(userId: string, limit = 50): Promise<UserActivityEventDto[]> {
    const res = await this.db.query(
      `SELECT id, user_id, event_type, description, ip_address, user_agent, metadata, created_at
       FROM user_activity_logs
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT $2`,
      [userId, limit]
    );

    return res.rows.map((row) => ({
      id: row.id,
      userId: row.user_id,
      eventType: row.event_type,
      description: row.description,
      ipAddress: row.ip_address,
      userAgent: row.user_agent,
      metadata: row.metadata,
      createdAt: row.created_at.toISOString(),
    }));
  }

  async getLoginAttempts(userId: string, email: string, limit = 50): Promise<UserLoginAttemptDto[]> {
    const res = await this.db.query(
      `SELECT id, user_id, email, ip_address, success, attempted_at
       FROM login_attempts
       WHERE user_id = $1 OR email = $2
       ORDER BY attempted_at DESC
       LIMIT $3`,
      [userId, email.toLowerCase().trim(), limit]
    );

    return res.rows.map((row) => ({
      id: row.id,
      userId: row.user_id,
      email: row.email,
      ipAddress: row.ip_address,
      success: row.success,
      attemptedAt: row.attempted_at.toISOString(),
    }));
  }

  async getActiveSessions(userId: string): Promise<UserSessionDto[]> {
    const res = await this.db.query(
      `SELECT id, user_id, user_agent, ip_address, expires_at, created_at, last_active_at
       FROM refresh_tokens
       WHERE user_id = $1 AND revoked_at IS NULL AND expires_at > CURRENT_TIMESTAMP
       ORDER BY created_at DESC`,
      [userId]
    );

    return res.rows.map((row, idx) => ({
      id: row.id,
      userId: row.user_id,
      userAgent: row.user_agent || 'Chrome on Windows Desktop',
      ipAddress: row.ip_address || '127.0.0.1',
      isCurrentSession: idx === 0, // Most recent active session is marked as current
      expiresAt: row.expires_at.toISOString(),
      createdAt: row.created_at.toISOString(),
      lastActiveAt: (row.last_active_at || row.created_at).toISOString(),
    }));
  }

  async revokeSession(userId: string, sessionId: string): Promise<boolean> {
    const res = await this.db.query(
      `UPDATE refresh_tokens
       SET revoked_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND user_id = $2 AND revoked_at IS NULL`,
      [sessionId, userId]
    );
    return (res.rowCount ?? 0) > 0;
  }

  async revokeAllOtherSessions(userId: string, currentSessionId?: string): Promise<number> {
    let sql = `
      UPDATE refresh_tokens
      SET revoked_at = CURRENT_TIMESTAMP
      WHERE user_id = $1 AND revoked_at IS NULL
    `;
    const params: any[] = [userId];

    if (currentSessionId) {
      sql += ' AND id != $2';
      params.push(currentSessionId);
    }

    const res = await this.db.query(sql, params);
    return res.rowCount ?? 0;
  }

  async createEmailVerificationToken(
    userId: string,
    tokenHash: string,
    expiresAt: Date
  ): Promise<void> {
    await this.db.query(
      `INSERT INTO email_verification_tokens (user_id, token_hash, expires_at)
       VALUES ($1, $2, $3)`,
      [userId, tokenHash, expiresAt]
    );
  }

  async verifyEmailToken(tokenHash: string): Promise<{ userId: string } | null> {
    const res = await this.db.query(
      `SELECT id, user_id, expires_at, used_at
       FROM email_verification_tokens
       WHERE token_hash = $1`,
      [tokenHash]
    );

    if (res.rows.length === 0) return null;
    const token = res.rows[0];

    if (token.used_at || new Date(token.expires_at) < new Date()) {
      return null;
    }

    await this.db.query(
      'UPDATE email_verification_tokens SET used_at = CURRENT_TIMESTAMP WHERE id = $1',
      [token.id]
    );

    return { userId: token.user_id };
  }

  async setEmailVerified(userId: string, verified = true): Promise<void> {
    await this.db.query(
      'UPDATE users SET email_verified = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [verified, userId]
    );
  }
}
