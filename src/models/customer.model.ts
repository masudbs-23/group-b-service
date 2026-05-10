import { pool } from "../config/database";
import type { LeadRow } from "../types/domain";
import type { CustomerRow } from "../types/domain";

export interface CreateCustomerInput {
  display_name: string;
  email?: string | null;
  phone?: string | null;
  notes?: string | null;
}

export async function createCustomer(
  input: CreateCustomerInput
): Promise<CustomerRow> {
  const { rows } = await pool.query<CustomerRow>(
    `INSERT INTO customers (display_name, email, phone, notes)
     VALUES ($1, $2, $3, $4)
     RETURNING id, display_name, email, phone, notes, created_at`,
    [
      input.display_name,
      input.email ?? null,
      input.phone ?? null,
      input.notes ?? null,
    ]
  );
  const row = rows[0];
  if (!row) throw new Error("Failed to create customer");
  return row;
}

export async function findCustomerById(
  id: string
): Promise<CustomerRow | null> {
  const { rows } = await pool.query<CustomerRow>(
    `SELECT id, display_name, email, phone, notes, created_at FROM customers WHERE id = $1`,
    [id]
  );
  return rows[0] ?? null;
}

export async function listCustomers(limit = 50): Promise<CustomerRow[]> {
  const { rows } = await pool.query<CustomerRow>(
    `SELECT id, display_name, email, phone, notes, created_at
     FROM customers ORDER BY created_at DESC LIMIT $1`,
    [limit]
  );
  return rows;
}

export async function listLeadsForCustomer(
  customerId: string
): Promise<LeadRow[]> {
  const { rows } = await pool.query<LeadRow>(
    `SELECT id, business_unit_id, customer_id, assigned_user_id, title, stage,
            estimated_value::text, intake_term, country, program, university, drop_off_reason,
            vertical_stage, transferred_from_lead_id,
            metadata, created_at, updated_at
     FROM leads WHERE customer_id = $1 ORDER BY updated_at DESC`,
    [customerId]
  );
  return rows;
}
