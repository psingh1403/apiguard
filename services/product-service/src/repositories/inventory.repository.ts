import { Injectable, BadRequestException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { ProductInventoryDto } from '@apiguard/shared-types';

@Injectable()
export class InventoryRepository {
  constructor(private readonly db: DatabaseService) {}

  async findByProductId(productId: string): Promise<ProductInventoryDto | null> {
    const res = await this.db.query('SELECT * FROM inventory WHERE product_id = $1', [productId]);
    if (res.rows.length === 0) return null;
    const row = res.rows[0];
    return {
      id: row.id,
      productId: row.product_id,
      availableQty: row.available_qty,
      reservedQty: row.reserved_qty,
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString(),
    };
  }

  async reserveStock(
    items: Array<{ productId: string; quantity: number }>
  ): Promise<{ success: boolean; reason?: string; failedItems?: any[] }> {
    const client = await this.db.getClient();
    try {
      await client.query('BEGIN');

      const failed: any[] = [];

      for (const item of items) {
        // Lock inventory row for update
        const res = await client.query(
          'SELECT * FROM inventory WHERE product_id = $1 FOR UPDATE',
          [item.productId]
        );

        if (res.rows.length === 0) {
          failed.push({ productId: item.productId, reason: 'Product inventory not found' });
          continue;
        }

        const inv = res.rows[0];
        if (inv.available_qty < item.quantity) {
          failed.push({
            productId: item.productId,
            requestedQty: item.quantity,
            availableQty: inv.available_qty,
            reason: 'Insufficient stock',
          });
        }
      }

      if (failed.length > 0) {
        await client.query('ROLLBACK');
        return {
          success: false,
          reason: 'One or more items do not have sufficient inventory',
          failedItems: failed,
        };
      }

      // Deduct available and increment reserved
      for (const item of items) {
        await client.query(
          `UPDATE inventory
           SET available_qty = available_qty - $1,
               reserved_qty = reserved_qty + $1
           WHERE product_id = $2`,
          [item.quantity, item.productId]
        );
      }

      await client.query('COMMIT');
      return { success: true };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async releaseStock(items: Array<{ productId: string; quantity: number }>): Promise<void> {
    const client = await this.db.getClient();
    try {
      await client.query('BEGIN');
      for (const item of items) {
        await client.query(
          `UPDATE inventory
           SET available_qty = available_qty + $1,
               reserved_qty = GREATEST(reserved_qty - $1, 0)
           WHERE product_id = $2`,
          [item.quantity, item.productId]
        );
      }
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}
