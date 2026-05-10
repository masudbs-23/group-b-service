import type { PoolClient } from "pg";
import { pool, withTransaction } from "../config/database";
import * as inventoryModel from "./inventory.model";

export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED";

export interface OrderRow {
  id: string;
  customer_id: string;
  dealer_id: string | null;
  lead_id: string | null;
  status: OrderStatus;
  placed_at: Date;
}

export interface OrderLineRow {
  id: string;
  order_id: string;
  product_id: string;
  qty: number;
  unit_price: string;
}

export async function createOrderWithLines(input: {
  customer_id: string;
  dealer_id?: string | null;
  lead_id?: string | null;
  lines: { product_id: string; qty: number; unit_price: number }[];
}): Promise<{ order: OrderRow; lines: OrderLineRow[] }> {
  if (!input.lines.length) throw new Error("Order requires at least one line");

  return withTransaction(async (client: PoolClient) => {
    const { rows: oRows } = await client.query<OrderRow>(
      `INSERT INTO orders (customer_id, dealer_id, lead_id, status)
       VALUES ($1, $2, $3, 'PENDING')
       RETURNING id, customer_id, dealer_id, lead_id, status, placed_at`,
      [input.customer_id, input.dealer_id ?? null, input.lead_id ?? null]
    );
    const order = oRows[0];
    if (!order) throw new Error("Failed to create order");

    const lines: OrderLineRow[] = [];
    for (const line of input.lines) {
      const { rows } = await client.query<OrderLineRow>(
        `INSERT INTO order_lines (order_id, product_id, qty, unit_price)
         VALUES ($1, $2, $3, $4)
         RETURNING id, order_id, product_id, qty, unit_price::text`,
        [order.id, line.product_id, line.qty, line.unit_price]
      );
      const lr = rows[0];
      if (!lr) throw new Error("Failed to create order line");
      lines.push(lr);
    }

    return { order, lines };
  });
}

export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus
): Promise<OrderRow | null> {
  const current = await pool.query<{ status: OrderStatus }>(
    `SELECT status FROM orders WHERE id = $1`,
    [orderId]
  );
  const prev = current.rows[0]?.status;

  if (status === "DELIVERED" && prev && prev !== "DELIVERED") {
    const lines = await pool.query<{ product_id: string; qty: number }>(
      `SELECT product_id, qty FROM order_lines WHERE order_id = $1`,
      [orderId]
    );
    for (const ln of lines.rows) {
      await inventoryModel.applyMovement({
        product_id: ln.product_id,
        qty_delta: -ln.qty,
        reason: "ORDER_DELIVERED",
        ref_type: "ORDER",
        ref_id: orderId,
      });
    }
  }

  const { rows } = await pool.query<OrderRow>(
    `UPDATE orders SET status = $2 WHERE id = $1
     RETURNING id, customer_id, dealer_id, lead_id, status, placed_at`,
    [orderId, status]
  );
  return rows[0] ?? null;
}

export async function getOrderWithLines(orderId: string): Promise<{
  order: OrderRow;
  lines: OrderLineRow[];
} | null> {
  const { rows: o } = await pool.query<OrderRow>(
    `SELECT id, customer_id, dealer_id, lead_id, status, placed_at FROM orders WHERE id = $1`,
    [orderId]
  );
  const order = o[0];
  if (!order) return null;
  const { rows: lines } = await pool.query<OrderLineRow>(
    `SELECT id, order_id, product_id, qty, unit_price::text FROM order_lines WHERE order_id = $1`,
    [orderId]
  );
  return { order, lines };
}
