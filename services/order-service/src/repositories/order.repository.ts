import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { OrderDto, OrderItemDto, OrderStatus, OrderStatusHistoryDto } from '@apiguard/shared-types';

export interface OrderEntity {
  id: string;
  order_number: string;
  user_id: string;
  status: OrderStatus;
  total_amount: string;
  currency: string;
  shipping_address: string | null;
  created_at: Date;
  updated_at: Date;
}

@Injectable()
export class OrderRepository {
  constructor(private readonly db: DatabaseService) {}

  async findAll(userId?: string, limit = 50, offset = 0): Promise<OrderDto[]> {
    let sql = 'SELECT * FROM orders';
    const params: any[] = [];
    if (userId) {
      sql += ' WHERE user_id = $1';
      params.push(userId);
    }
    sql += ` ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const ordersRes = await this.db.query<OrderEntity>(sql, params);
    const orders: OrderDto[] = [];

    for (const row of ordersRes.rows) {
      const itemsRes = await this.db.query(
        'SELECT * FROM order_items WHERE order_id = $1',
        [row.id]
      );
      orders.push({
        id: row.id,
        orderNumber: row.order_number,
        userId: row.user_id,
        status: row.status,
        totalAmount: parseFloat(row.total_amount),
        currency: row.currency,
        shippingAddress: row.shipping_address,
        items: itemsRes.rows.map((item) => ({
          id: item.id,
          productId: item.product_id,
          productName: item.product_name,
          quantity: item.quantity,
          unitPrice: parseFloat(item.unit_price),
          totalPrice: parseFloat(item.total_price),
        })),
        createdAt: row.created_at.toISOString(),
        updatedAt: row.updated_at.toISOString(),
      });
    }

    return orders;
  }

  async findById(id: string): Promise<OrderDto | null> {
    const res = await this.db.query<OrderEntity>(
      'SELECT * FROM orders WHERE id = $1',
      [id]
    );
    if (res.rows.length === 0) return null;
    const row = res.rows[0];

    const itemsRes = await this.db.query(
      'SELECT * FROM order_items WHERE order_id = $1',
      [row.id]
    );
    const historyRes = await this.db.query(
      'SELECT * FROM order_status_history WHERE order_id = $1 ORDER BY changed_at ASC',
      [row.id]
    );

    return {
      id: row.id,
      orderNumber: row.order_number,
      userId: row.user_id,
      status: row.status,
      totalAmount: parseFloat(row.total_amount),
      currency: row.currency,
      shippingAddress: row.shipping_address,
      items: itemsRes.rows.map((item) => ({
        id: item.id,
        productId: item.product_id,
        productName: item.product_name,
        quantity: item.quantity,
        unitPrice: parseFloat(item.unit_price),
        totalPrice: parseFloat(item.total_price),
      })),
      statusHistory: historyRes.rows.map((h) => ({
        id: h.id,
        orderId: h.order_id,
        oldStatus: h.old_status,
        newStatus: h.new_status,
        changedAt: h.changed_at.toISOString(),
        changedBy: h.changed_by,
      })),
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString(),
    };
  }

  async createOrderWithItems(
    data: {
      orderNumber: string;
      userId: string;
      totalAmount: number;
      currency?: string;
      shippingAddress?: string;
      items: Array<{
        productId: string;
        productName: string;
        quantity: number;
        unitPrice: number;
        totalPrice: number;
      }>;
    }
  ): Promise<OrderDto> {
    const client = await this.db.getClient();
    try {
      await client.query('BEGIN');

      const insertOrderSql = `
        INSERT INTO orders (order_number, user_id, status, total_amount, currency, shipping_address)
        VALUES ($1, $2, 'PENDING', $3, $4, $5)
        RETURNING *
      `;
      const orderRes = await client.query<OrderEntity>(insertOrderSql, [
        data.orderNumber,
        data.userId,
        data.totalAmount,
        data.currency ?? 'USD',
        data.shippingAddress ?? null,
      ]);
      const order = orderRes.rows[0];

      for (const item of data.items) {
        await client.query(
          `INSERT INTO order_items (order_id, product_id, product_name, quantity, unit_price, total_price)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [order.id, item.productId, item.productName, item.quantity, item.unitPrice, item.totalPrice]
        );
      }

      await client.query(
        `INSERT INTO order_status_history (order_id, old_status, new_status, changed_by)
         VALUES ($1, NULL, 'PENDING', 'customer')`,
        [order.id]
      );

      await client.query('COMMIT');
      return (await this.findById(order.id))!;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async updateOrderStatus(
    orderId: string,
    newStatus: OrderStatus,
    changedBy = 'system'
  ): Promise<OrderDto | null> {
    const client = await this.db.getClient();
    try {
      await client.query('BEGIN');

      const current = await client.query('SELECT status FROM orders WHERE id = $1 FOR UPDATE', [orderId]);
      if (current.rows.length === 0) {
        await client.query('ROLLBACK');
        return null;
      }

      const oldStatus = current.rows[0].status;
      await client.query('UPDATE orders SET status = $1 WHERE id = $2', [newStatus, orderId]);

      await client.query(
        `INSERT INTO order_status_history (order_id, old_status, new_status, changed_by)
         VALUES ($1, $2, $3, $4)`,
        [orderId, oldStatus, newStatus, changedBy]
      );

      await client.query('COMMIT');
      return this.findById(orderId);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}
