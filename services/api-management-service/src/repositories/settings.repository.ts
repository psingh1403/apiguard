import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class SettingsRepository {
  constructor(private readonly db: DatabaseService) {}

  async getSetting<T = any>(key: string): Promise<T | null> {
    const query = `SELECT value FROM platform_settings WHERE key = $1`;
    const result = await this.db.query(query, [key]);
    if (result.rows.length === 0) return null;
    return result.rows[0].value as T;
  }

  async getAllSettings(): Promise<Record<string, any>> {
    const query = `SELECT key, value FROM platform_settings`;
    const result = await this.db.query(query);
    const settings: Record<string, any> = {};
    for (const row of result.rows) {
      settings[row.key] = row.value;
    }
    return settings;
  }

  async setSetting(key: string, value: any): Promise<void> {
    const query = `
      INSERT INTO platform_settings (key, value, updated_at)
      VALUES ($1, $2, CURRENT_TIMESTAMP)
      ON CONFLICT (key) DO UPDATE
      SET value = $2, updated_at = CURRENT_TIMESTAMP
    `;
    await this.db.query(query, [key, JSON.stringify(value)]);
  }
}
