import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { Pool, QueryResult, QueryResultRow } from 'pg';
import { loadApiManagementConfig } from '@apiguard/shared-config';
import { createLogger, StructuredLogger } from '@apiguard/shared-logger';

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private pool: Pool;
  private logger: StructuredLogger;

  constructor() {
    this.logger = createLogger('api-management-db');
    const config = loadApiManagementConfig();
    this.pool = new Pool({
      connectionString: config.DATABASE_URL,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    });
  }

  async onModuleInit() {
    try {
      const client = await this.pool.connect();
      this.logger.info('Connected to api_management_db successfully');
      client.release();
    } catch (error) {
      this.logger.error('Failed to connect to api_management_db', error);
    }
  }

  async onModuleDestroy() {
    await this.pool.end();
    this.logger.info('Closed api_management_db connection pool');
  }

  async query<R extends QueryResultRow = any, I extends any[] = any[]>(
    text: string,
    params?: I
  ): Promise<QueryResult<R>> {
    const start = Date.now();
    try {
      const res = await this.pool.query<R>(text, params);
      const duration = Date.now() - start;
      this.logger.debug('Executed query', { text, durationMs: duration, rowCount: res.rowCount });
      return res;
    } catch (error) {
      this.logger.error('Database query error', error, { text });
      throw error;
    }
  }

  async getClient() {
    return this.pool.connect();
  }

  async healthCheck(): Promise<boolean> {
    try {
      await this.pool.query('SELECT 1');
      return true;
    } catch {
      return false;
    }
  }
}
