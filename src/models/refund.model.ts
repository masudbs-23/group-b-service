import { pool } from "../config/database";

export type RefundStatus =
  | "REQUESTED"
  | "APPROVED"
  | "REJECTED"
  | "COMPLETED";

export interface RefundRow {
  id: string;
  payment_id: string | null;
  lead_id: string | null;
  amount: string;
  reason: string | null;
  status: RefundStatus;
  created_at: Date;
}

export async function createRefund(input: {
  payment_id?: string | null;
  lead_id?: string | null;
  amount: number;
  reason?: string | null;
}): Promise<RefundRow> {
  const { rows } = await pool.query<RefundRow>(
    `INSERT INTO refunds (payment_id, lead_id, amount, reason)
     VALUES ($1, $2, $3, $4)
     RETURNING id, payment_id, lead_id, amount::text, reason, status, created_at`,
    [
      input.payment_id ?? null,
      input.lead_id ?? null,
      input.amount,
      input.reason ?? null,
    ]
  );
  const row = rows[0];
  if (!row) throw new Error("Failed to create refund");
  return row;
}

export async function updateRefundStatus(
  id: string,
  status: RefundStatus
): Promise<RefundRow | null> {
  const { rows } = await pool.query<RefundRow>(
    `UPDATE refunds SET status = $2 WHERE id = $1
     RETURNING id, payment_id, lead_id, amount::text, reason, status, created_at`,
    [id, status]
  );
  return rows[0] ?? null;
}

export async function listRefunds(limit = 100): Promise<RefundRow[]> {
  const { rows } = await pool.query<RefundRow>(
    `SELECT id, payment_id, lead_id, amount::text, reason, status, created_at
     FROM refunds ORDER BY created_at DESC LIMIT $1`,
    [limit]
  );
  return rows;
}
