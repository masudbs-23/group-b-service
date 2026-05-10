import { pool } from "../config/database";

export type ApprovalType =
  | "DISCOUNT"
  | "SPECIAL_PRICING"
  | "COMMISSION_VALIDATION";
export type ApprovalStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface ApprovalRow {
  id: string;
  type: ApprovalType;
  payload: Record<string, unknown>;
  status: ApprovalStatus;
  requester_id: string;
  approver_id: string | null;
  comment: string | null;
  created_at: Date;
  decided_at: Date | null;
}

export async function createApproval(input: {
  type: ApprovalType;
  requester_id: string;
  payload?: Record<string, unknown>;
}): Promise<ApprovalRow> {
  const { rows } = await pool.query<ApprovalRow>(
    `INSERT INTO approval_requests (type, requester_id, payload)
     VALUES ($1, $2, COALESCE($3::jsonb, '{}'::jsonb))
     RETURNING id, type, payload, status, requester_id, approver_id, comment, created_at, decided_at`,
    [input.type, input.requester_id, input.payload ?? {}]
  );
  const row = rows[0];
  if (!row) throw new Error("Failed to create approval");
  return normalizePayload(row);
}

export async function decideApproval(input: {
  id: string;
  approver_id: string;
  status: Extract<ApprovalStatus, "APPROVED" | "REJECTED">;
  comment?: string | null;
}): Promise<ApprovalRow | null> {
  const { rows } = await pool.query<ApprovalRow>(
    `UPDATE approval_requests
     SET status = $2, approver_id = $3, comment = $4, decided_at = now()
     WHERE id = $1 AND status = 'PENDING'
     RETURNING id, type, payload, status, requester_id, approver_id, comment, created_at, decided_at`,
    [input.id, input.status, input.approver_id, input.comment ?? null]
  );
  const row = rows[0];
  return row ? normalizePayload(row) : null;
}

export async function listPendingApprovals(): Promise<ApprovalRow[]> {
  const { rows } = await pool.query<ApprovalRow>(
    `SELECT id, type, payload, status, requester_id, approver_id, comment, created_at, decided_at
     FROM approval_requests WHERE status = 'PENDING' ORDER BY created_at DESC`
  );
  return rows.map(normalizePayload);
}

function normalizePayload(row: ApprovalRow): ApprovalRow {
  if (row.payload && typeof row.payload === "string") {
    try {
      row.payload = JSON.parse(row.payload as unknown as string) as Record<
        string,
        unknown
      >;
    } catch {
      row.payload = {};
    }
  }
  return row;
}
