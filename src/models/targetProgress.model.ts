import { pool } from "../config/database";

export interface TargetProgressRow {
  id: string;
  sales_target_id: string;
  snapshot_date: string;
  revenue_achieved: string;
  units_achieved: number;
  conversion_pct: string | null;
  created_at: Date;
}

export async function upsertSnapshot(input: {
  sales_target_id: string;
  snapshot_date: string;
  revenue_achieved?: number;
  units_achieved?: number;
  conversion_pct?: number | null;
}): Promise<TargetProgressRow> {
  const { rows } = await pool.query<TargetProgressRow>(
    `INSERT INTO target_progress_snapshots (sales_target_id, snapshot_date, revenue_achieved, units_achieved, conversion_pct)
     VALUES ($1, $2, COALESCE($3, 0), COALESCE($4, 0), $5)
     ON CONFLICT (sales_target_id, snapshot_date) DO UPDATE SET
       revenue_achieved = EXCLUDED.revenue_achieved,
       units_achieved = EXCLUDED.units_achieved,
       conversion_pct = EXCLUDED.conversion_pct
     RETURNING id, sales_target_id, snapshot_date::text, revenue_achieved::text, units_achieved, conversion_pct::text, created_at`,
    [
      input.sales_target_id,
      input.snapshot_date,
      input.revenue_achieved ?? 0,
      input.units_achieved ?? 0,
      input.conversion_pct ?? null,
    ]
  );
  const row = rows[0];
  if (!row) throw new Error("Failed to upsert progress snapshot");
  return row;
}

export async function listSnapshotsForTarget(
  salesTargetId: string
): Promise<TargetProgressRow[]> {
  const { rows } = await pool.query<TargetProgressRow>(
    `SELECT id, sales_target_id, snapshot_date::text, revenue_achieved::text, units_achieved, conversion_pct::text, created_at
     FROM target_progress_snapshots WHERE sales_target_id = $1 ORDER BY snapshot_date`,
    [salesTargetId]
  );
  return rows;
}

export async function sumRevenueForTargetInMonth(
  salesTargetId: string,
  monthStart: string
): Promise<number> {
  const { rows } = await pool.query<{ s: string }>(
    `SELECT COALESCE(SUM(revenue_achieved), 0)::text AS s
     FROM target_progress_snapshots
     WHERE sales_target_id = $1
       AND snapshot_date >= $2::date
       AND snapshot_date < ($2::date + INTERVAL '1 month')`,
    [salesTargetId, monthStart]
  );
  return Number(rows[0]?.s ?? 0);
}
