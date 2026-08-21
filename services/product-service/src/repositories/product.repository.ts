import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { ProductDto, ProductStatus } from '@apiguard/shared-types';

export interface ProductEntity {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sku: string;
  category_id: string;
  price: string;
  currency: string;
  status: ProductStatus;
  category_name?: string;
  available_qty?: number;
  reserved_qty?: number;
  created_at: Date;
  updated_at: Date;
}

@Injectable()
export class ProductRepository {
  constructor(private readonly db: DatabaseService) {}

  async findAll(categorySlug?: string, status?: ProductStatus): Promise<ProductDto[]> {
    let sql = `
      SELECT p.id, p.name, p.slug, p.description, p.sku, p.category_id,
             p.price, p.currency, p.status, p.created_at, p.updated_at,
             c.name as category_name,
             COALESCE(i.available_qty, 0) as available_qty,
             COALESCE(i.reserved_qty, 0) as reserved_qty
      FROM products p
      INNER JOIN categories c ON c.id = p.category_id
      LEFT JOIN inventory i ON i.product_id = p.id
      WHERE 1=1
    `;
    const params: any[] = [];
    let idx = 1;

    if (categorySlug) {
      sql += ` AND c.slug = $${idx++}`;
      params.push(categorySlug);
    }
    if (status) {
      sql += ` AND p.status = $${idx++}`;
      params.push(status);
    }

    sql += ' ORDER BY p.created_at DESC';

    const res = await this.db.query<ProductEntity>(sql, params);
    return res.rows.map((row) => ({
      id: row.id,
      name: row.name,
      slug: row.slug,
      description: row.description,
      sku: row.sku,
      categoryId: row.category_id,
      categoryName: row.category_name,
      price: parseFloat(row.price),
      currency: row.currency,
      status: row.status,
      inventory: {
        availableQty: Number(row.available_qty),
        reservedQty: Number(row.reserved_qty),
      },
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString(),
    }));
  }

  async findById(id: string): Promise<ProductDto | null> {
    const sql = `
      SELECT p.id, p.name, p.slug, p.description, p.sku, p.category_id,
             p.price, p.currency, p.status, p.created_at, p.updated_at,
             c.name as category_name,
             COALESCE(i.available_qty, 0) as available_qty,
             COALESCE(i.reserved_qty, 0) as reserved_qty
      FROM products p
      INNER JOIN categories c ON c.id = p.category_id
      LEFT JOIN inventory i ON i.product_id = p.id
      WHERE p.id = $1
    `;
    const res = await this.db.query<ProductEntity>(sql, [id]);
    if (res.rows.length === 0) return null;

    const row = res.rows[0];
    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      description: row.description,
      sku: row.sku,
      categoryId: row.category_id,
      categoryName: row.category_name,
      price: parseFloat(row.price),
      currency: row.currency,
      status: row.status,
      inventory: {
        availableQty: Number(row.available_qty),
        reservedQty: Number(row.reserved_qty),
      },
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString(),
    };
  }

  async findBySku(sku: string): Promise<ProductDto | null> {
    const sql = `
      SELECT p.id, p.name, p.slug, p.description, p.sku, p.category_id,
             p.price, p.currency, p.status, p.created_at, p.updated_at,
             c.name as category_name,
             COALESCE(i.available_qty, 0) as available_qty,
             COALESCE(i.reserved_qty, 0) as reserved_qty
      FROM products p
      INNER JOIN categories c ON c.id = p.category_id
      LEFT JOIN inventory i ON i.product_id = p.id
      WHERE p.sku = $1
    `;
    const res = await this.db.query<ProductEntity>(sql, [sku]);
    if (res.rows.length === 0) return null;

    const row = res.rows[0];
    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      description: row.description,
      sku: row.sku,
      categoryId: row.category_id,
      categoryName: row.category_name,
      price: parseFloat(row.price),
      currency: row.currency,
      status: row.status,
      inventory: {
        availableQty: Number(row.available_qty),
        reservedQty: Number(row.reserved_qty),
      },
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString(),
    };
  }

  async create(data: {
    name: string;
    slug: string;
    description?: string;
    sku: string;
    categoryId: string;
    price: number;
    currency?: string;
    initialStock?: number;
  }): Promise<ProductDto> {
    const client = await this.db.getClient();
    try {
      await client.query('BEGIN');

      const productSql = `
        INSERT INTO products (name, slug, description, sku, category_id, price, currency, status)
        VALUES ($1, $2, $3, $4, $5, $6, $7, 'active')
        RETURNING *
      `;
      const productRes = await client.query<ProductEntity>(productSql, [
        data.name,
        data.slug,
        data.description ?? null,
        data.sku,
        data.categoryId,
        data.price,
        data.currency ?? 'USD',
      ]);

      const product = productRes.rows[0];

      // Initial inventory
      const initialStock = data.initialStock ?? 0;
      await client.query(
        'INSERT INTO inventory (product_id, available_qty, reserved_qty) VALUES ($1, $2, 0)',
        [product.id, initialStock]
      );

      // Record price history
      await client.query(
        'INSERT INTO product_prices (product_id, price, currency, effective_from) VALUES ($1, $2, $3, CURRENT_TIMESTAMP)',
        [product.id, data.price, data.currency ?? 'USD']
      );

      await client.query('COMMIT');
      return (await this.findById(product.id))!;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async update(
    id: string,
    data: { name?: string; description?: string; price?: number; status?: ProductStatus }
  ): Promise<ProductDto | null> {
    const client = await this.db.getClient();
    try {
      await client.query('BEGIN');

      const fields: string[] = [];
      const values: any[] = [];
      let idx = 1;

      if (data.name !== undefined) {
        fields.push(`name = $${idx++}`);
        values.push(data.name);
      }
      if (data.description !== undefined) {
        fields.push(`description = $${idx++}`);
        values.push(data.description);
      }
      if (data.status !== undefined) {
        fields.push(`status = $${idx++}`);
        values.push(data.status);
      }
      if (data.price !== undefined) {
        fields.push(`price = $${idx++}`);
        values.push(data.price);

        // Record price history update
        await client.query(
          `UPDATE product_prices SET effective_to = CURRENT_TIMESTAMP
           WHERE product_id = $1 AND effective_to IS NULL`,
          [id]
        );
        await client.query(
          `INSERT INTO product_prices (product_id, price, currency, effective_from)
           VALUES ($1, $2, 'USD', CURRENT_TIMESTAMP)`,
          [id, data.price]
        );
      }

      if (fields.length > 0) {
        values.push(id);
        const sql = `UPDATE products SET ${fields.join(', ')} WHERE id = $${idx}`;
        await client.query(sql, values);
      }

      await client.query('COMMIT');
      return this.findById(id);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}
