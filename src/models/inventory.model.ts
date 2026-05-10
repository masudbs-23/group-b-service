import type { PoolClient } from "pg";
import { pool, withTransaction } from "../config/database";

export interface InventoryMovementRow {
  id: string;
  product_id: string;
  qty_delta: number;
  reason: string;
  ref_type: string | null;
  ref_id: string | null;
  created_at: Date;
}

export async function applyMovement(input: {
  product_id: string;
  qty_delta: number;
  reason: string;
  ref_type?: string | null;
  ref_id?: string | null;
}): Promise<InventoryMovementRow> {
  return withTransaction(async (client: PoolClient) => {
    const { rows } = await client.query<InventoryMovementRow>(
      `INSERT INTO inventory_movements (product_id, qty_delta, reason, ref_type, ref_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, product_id, qty_delta, reason, ref_type, ref_id, created_at`,
      [
        input.product_id,
        input.qty_delta,
        input.reason,
        input.ref_type ?? null,
        input.ref_id ?? null,
      ]
    );
    const row = rows[0];
    if (!row) throw new Error("Failed to record movement");

    await client.query(
      `UPDATE products SET stock_qty = stock_qty + $2 WHERE id = $1`,
      [input.product_id, input.qty_delta]
    );
    return row;
  });
}

export async function listMovements(
  productId: string,
  limit = 100
): Promise<InventoryMovementRow[]> {
  const { rows } = await pool.query<InventoryMovementRow>(
    `SELECT id, product_id, qty_delta, reason, ref_type, ref_id, created_at
     FROM inventory_movements WHERE product_id = $1 ORDER BY created_at DESC LIMIT $2`,
    [productId, limit]
  );
  return rows;
}
