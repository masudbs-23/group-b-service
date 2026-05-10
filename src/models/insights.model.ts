import { pool } from "../config/database";

export interface LowStockRow {
  id: string;
  sku: string;
  name: string;
  stock_qty: number;
  reorder_level_qty: number;
}

export async function listLowStockProducts(): Promise<LowStockRow[]> {
  const { rows } = await pool.query<LowStockRow>(
    `SELECT id, sku, name, stock_qty, reorder_level_qty
     FROM products WHERE stock_qty <= reorder_level_qty
     ORDER BY stock_qty ASC`
  );
  return rows;
}

export interface FastMovingRow {
  product_id: string;
  sku: string;
  name: string;
  outbound_qty: string;
}

export async function listFastMovingProducts(
  days = 30,
  limit = 10
): Promise<FastMovingRow[]> {
  const { rows } = await pool.query<FastMovingRow>(
    `SELECT p.id::text AS product_id, p.sku, p.name,
            SUM(CASE WHEN im.qty_delta < 0 THEN -im.qty_delta ELSE 0 END)::text AS outbound_qty
     FROM products p
     JOIN inventory_movements im ON im.product_id = p.id
     WHERE im.created_at >= now() - ($1::int * INTERVAL '1 day')
     GROUP BY p.id, p.sku, p.name
     ORDER BY SUM(CASE WHEN im.qty_delta < 0 THEN -im.qty_delta ELSE 0 END) DESC
     LIMIT $2`,
    [days, limit]
  );
  return rows;
}
