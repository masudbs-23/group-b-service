import { pool } from "../config/database";

export interface ServiceContractRow {
  id: string;
  lead_id: string;
  start_date: string;
  end_date: string | null;
  delivery_status: string;
  repeat_client: boolean;
  notes: string | null;
  created_at: Date;
}

export async function createContract(input: {
  lead_id: string;
  start_date: string;
  end_date?: string | null;
  delivery_status?: string;
  repeat_client?: boolean;
  notes?: string | null;
}): Promise<ServiceContractRow> {
  const { rows } = await pool.query<ServiceContractRow>(
    `INSERT INTO service_contracts (lead_id, start_date, end_date, delivery_status, repeat_client, notes)
     VALUES ($1, $2, $3, COALESCE($4, 'ONGOING'), COALESCE($5, false), $6)
     RETURNING id, lead_id, start_date::text, end_date::text, delivery_status, repeat_client, notes, created_at`,
    [
      input.lead_id,
      input.start_date,
      input.end_date ?? null,
      input.delivery_status ?? null,
      input.repeat_client ?? false,
      input.notes ?? null,
    ]
  );
  const row = rows[0];
  if (!row) throw new Error("Failed to create contract");
  return row;
}

export async function listByLead(leadId: string): Promise<ServiceContractRow[]> {
  const { rows } = await pool.query<ServiceContractRow>(
    `SELECT id, lead_id, start_date::text, end_date::text, delivery_status, repeat_client, notes, created_at
     FROM service_contracts WHERE lead_id = $1 ORDER BY start_date DESC`,
    [leadId]
  );
  return rows;
}

export async function updateDelivery(
  id: string,
  delivery_status: string
): Promise<ServiceContractRow | null> {
  const { rows } = await pool.query<ServiceContractRow>(
    `UPDATE service_contracts SET delivery_status = $2
     WHERE id = $1
     RETURNING id, lead_id, start_date::text, end_date::text, delivery_status, repeat_client, notes, created_at`,
    [id, delivery_status]
  );
  return rows[0] ?? null;
}
