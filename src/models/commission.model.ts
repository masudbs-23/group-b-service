import { pool } from "../config/database";

export type CommissionStatus = "PENDING" | "APPROVED" | "PAID";

export interface CommissionRow {
  id: string;
  user_id: string;
  lead_id: string | null;
  order_id: string | null;
  amount: string;
  rule_label: string | null;
  status: CommissionStatus;
  created_at: Date;
}

export async function createCommission(input: {
  user_id: string;
  lead_id?: string | null;
  order_id?: string | null;
  amount: number;
  rule_label?: string | null;
}): Promise<CommissionRow> {
  const { rows } = await pool.query<CommissionRow>(
    `INSERT INTO commissions (user_id, lead_id, order_id, amount, rule_label)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, user_id, lead_id, order_id, amount::text, rule_label, status, created_at`,
    [
      input.user_id,
      input.lead_id ?? null,
      input.order_id ?? null,
      input.amount,
      input.rule_label ?? null,
    ]
  );
  const row = rows[0];
  if (!row) throw new Error("Failed to create commission");
  return row;
}

export async function addRevenueSplit(input: {
  commission_id: string;
  party_name: string;
  percent_share: number;
  amount: number;
}): Promise<void> {
  await pool.query(
    `INSERT INTO revenue_splits (commission_id, party_name, percent_share, amount)
     VALUES ($1, $2, $3, $4)`,
    [
      input.commission_id,
      input.party_name,
      input.percent_share,
      input.amount,
    ]
  );
}

export async function listCommissions(limit = 200): Promise<CommissionRow[]> {
  const { rows } = await pool.query<CommissionRow>(
    `SELECT id, user_id, lead_id, order_id, amount::text, rule_label, status, created_at
     FROM commissions ORDER BY created_at DESC LIMIT $1`,
    [limit]
  );
  return rows;
}

export async function updateCommissionStatus(
  id: string,
  status: CommissionStatus
): Promise<CommissionRow | null> {
  const { rows } = await pool.query<CommissionRow>(
    `UPDATE commissions SET status = $2 WHERE id = $1
     RETURNING id, user_id, lead_id, order_id, amount::text, rule_label, status, created_at`,
    [id, status]
  );
  return rows[0] ?? null;
}
