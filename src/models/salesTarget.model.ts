import { pool } from "../config/database";
import type { SalesTargetRow, TargetStatus } from "../types/domain";

export interface CreateSalesTargetInput {
  user_id: string;
  business_unit_id?: string | null;
  period_start: string;
  period_end: string;
  revenue_target?: number | null;
  units_target?: number | null;
  conversion_target_pct?: number | null;
  status?: TargetStatus;
}

export async function createSalesTarget(
  input: CreateSalesTargetInput
): Promise<SalesTargetRow> {
  const { rows } = await pool.query<SalesTargetRow>(
    `INSERT INTO sales_targets (
       user_id, business_unit_id, period_start, period_end,
       revenue_target, units_target, conversion_target_pct, status
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, COALESCE($8, 'PENDING_APPROVAL'::target_status))
     RETURNING id, user_id, business_unit_id,
       period_start::text, period_end::text,
       revenue_target::text, units_target, conversion_target_pct::text,
       status, supervisor_comment, submitted_at, decided_at,
       created_at, updated_at`,
    [
      input.user_id,
      input.business_unit_id ?? null,
      input.period_start,
      input.period_end,
      input.revenue_target ?? null,
      input.units_target ?? null,
      input.conversion_target_pct ?? null,
      input.status ?? null,
    ]
  );
  const row = rows[0];
  if (!row) throw new Error("Failed to create sales target");
  return row;
}

export async function updateTargetStatus(
  id: string,
  status: TargetStatus,
  supervisor_comment?: string | null
): Promise<SalesTargetRow | null> {
  const { rows } = await pool.query<SalesTargetRow>(
    `UPDATE sales_targets
     SET status = $2,
         supervisor_comment = COALESCE($3, supervisor_comment),
         decided_at = CASE WHEN $2 IN ('APPROVED', 'NEEDS_REVISION', 'LOCKED') THEN now() ELSE decided_at END,
         updated_at = now()
     WHERE id = $1
     RETURNING id, user_id, business_unit_id,
       period_start::text, period_end::text,
       revenue_target::text, units_target, conversion_target_pct::text,
       status, supervisor_comment, submitted_at, decided_at,
       created_at, updated_at`,
    [id, status, supervisor_comment ?? null]
  );
  return rows[0] ?? null;
}

export async function listTargetsForUser(
  userId: string
): Promise<SalesTargetRow[]> {
  const { rows } = await pool.query<SalesTargetRow>(
    `SELECT id, user_id, business_unit_id,
            period_start::text, period_end::text,
            revenue_target::text, units_target, conversion_target_pct::text,
            status, supervisor_comment, submitted_at, decided_at,
            created_at, updated_at
     FROM sales_targets WHERE user_id = $1 ORDER BY period_start DESC`,
    [userId]
  );
  return rows;
}

export async function findSalesTargetById(
  id: string
): Promise<SalesTargetRow | null> {
  const { rows } = await pool.query<SalesTargetRow>(
    `SELECT id, user_id, business_unit_id,
            period_start::text, period_end::text,
            revenue_target::text, units_target, conversion_target_pct::text,
            status, supervisor_comment, submitted_at, decided_at,
            created_at, updated_at
     FROM sales_targets WHERE id = $1`,
    [id]
  );
  return rows[0] ?? null;
}

export async function resubmitTargetAfterRevision(input: {
  id: string;
  revenue_target?: number | null;
  units_target?: number | null;
  conversion_target_pct?: number | null;
}): Promise<SalesTargetRow | null> {
  const { rows } = await pool.query<SalesTargetRow>(
    `UPDATE sales_targets SET
       revenue_target = COALESCE($2, revenue_target),
       units_target = COALESCE($3, units_target),
       conversion_target_pct = COALESCE($4, conversion_target_pct),
       status = 'PENDING_APPROVAL',
       supervisor_comment = NULL,
       submitted_at = now(),
       updated_at = now()
     WHERE id = $1 AND status = 'NEEDS_REVISION'
     RETURNING id, user_id, business_unit_id,
       period_start::text, period_end::text,
       revenue_target::text, units_target, conversion_target_pct::text,
       status, supervisor_comment, submitted_at, decided_at,
       created_at, updated_at`,
    [
      input.id,
      input.revenue_target ?? null,
      input.units_target ?? null,
      input.conversion_target_pct ?? null,
    ]
  );
  return rows[0] ?? null;
}
