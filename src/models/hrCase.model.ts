import { pool } from "../config/database";

export type HrCaseStatus = "OPEN" | "IN_PROGRESS" | "CLOSED" | "REPLACED";

export interface HrReplacementCaseRow {
  id: string;
  user_id: string;
  initiated_by: string | null;
  status: HrCaseStatus;
  replacement_user_id: string | null;
  notes: string | null;
  created_at: Date;
}

export async function createHrCase(input: {
  user_id: string;
  initiated_by?: string | null;
  notes?: string | null;
}): Promise<HrReplacementCaseRow> {
  const { rows } = await pool.query<HrReplacementCaseRow>(
    `INSERT INTO hr_replacement_cases (user_id, initiated_by, notes)
     VALUES ($1, $2, $3)
     RETURNING id, user_id, initiated_by, status, replacement_user_id, notes, created_at`,
    [input.user_id, input.initiated_by ?? null, input.notes ?? null]
  );
  const row = rows[0];
  if (!row) throw new Error("Failed to create HR case");
  return row;
}

export async function updateHrCase(input: {
  id: string;
  status?: HrCaseStatus;
  replacement_user_id?: string | null;
  notes?: string | null;
}): Promise<HrReplacementCaseRow | null> {
  const { rows } = await pool.query<HrReplacementCaseRow>(
    `UPDATE hr_replacement_cases SET
       status = COALESCE($2, status),
       replacement_user_id = COALESCE($3, replacement_user_id),
       notes = COALESCE($4, notes)
     WHERE id = $1
     RETURNING id, user_id, initiated_by, status, replacement_user_id, notes, created_at`,
    [
      input.id,
      input.status ?? null,
      input.replacement_user_id ?? null,
      input.notes ?? null,
    ]
  );
  return rows[0] ?? null;
}

export async function listHrCases(limit = 100): Promise<HrReplacementCaseRow[]> {
  const { rows } = await pool.query<HrReplacementCaseRow>(
    `SELECT id, user_id, initiated_by, status, replacement_user_id, notes, created_at
     FROM hr_replacement_cases ORDER BY created_at DESC LIMIT $1`,
    [limit]
  );
  return rows;
}
