import { pool } from "../config/database";

export interface ProductRow {
  id: string;
  sku: string;
  name: string;
  cost_price: string;
  sale_price: string;
  reorder_level_qty: number;
  stock_qty: number;
  created_at: Date;
}

export async function createProduct(input: {
  sku: string;
  name: string;
  cost_price?: number;
  sale_price?: number;
  reorder_level_qty?: number;
  stock_qty?: number;
}): Promise<ProductRow> {
  const { rows } = await pool.query<ProductRow>(
    `INSERT INTO products (sku, name, cost_price, sale_price, reorder_level_qty, stock_qty)
     VALUES ($1, $2, COALESCE($3, 0), COALESCE($4, 0), COALESCE($5, 0), COALESCE($6, 0))
     RETURNING id, sku, name, cost_price::text, sale_price::text, reorder_level_qty, stock_qty, created_at`,
    [
      input.sku,
      input.name,
      input.cost_price ?? 0,
      input.sale_price ?? 0,
      input.reorder_level_qty ?? 0,
      input.stock_qty ?? 0,
    ]
  );
  const row = rows[0];
  if (!row) throw new Error("Failed to create product");
  return row;
}

export async function listProducts(limit = 200): Promise<ProductRow[]> {
  const { rows } = await pool.query<ProductRow>(
    `SELECT id, sku, name, cost_price::text, sale_price::text, reorder_level_qty, stock_qty, created_at
     FROM products ORDER BY name LIMIT $1`,
    [limit]
  );
  return rows;
}

export async function findProductById(
  id: string
): Promise<ProductRow | null> {
  const { rows } = await pool.query<ProductRow>(
    `SELECT id, sku, name, cost_price::text, sale_price::text, reorder_level_qty, stock_qty, created_at
     FROM products WHERE id = $1`,
    [id]
  );
  return rows[0] ?? null;
}
