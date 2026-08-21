import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { CategoryDto } from '@apiguard/shared-types';

@Injectable()
export class CategoryRepository {
  constructor(private readonly db: DatabaseService) {}

  async findAll(): Promise<CategoryDto[]> {
    const res = await this.db.query('SELECT * FROM categories ORDER BY name ASC');
    return res.rows.map((row) => ({
      id: row.id,
      name: row.name,
      slug: row.slug,
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString(),
    }));
  }

  async findById(id: string): Promise<CategoryDto | null> {
    const res = await this.db.query('SELECT * FROM categories WHERE id = $1', [id]);
    if (res.rows.length === 0) return null;
    const row = res.rows[0];
    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString(),
    };
  }

  async create(name: string, slug: string): Promise<CategoryDto> {
    const res = await this.db.query(
      'INSERT INTO categories (name, slug) VALUES ($1, $2) RETURNING *',
      [name, slug.toLowerCase().trim()]
    );
    const row = res.rows[0];
    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString(),
    };
  }
}
