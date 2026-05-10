import { randomUUID } from "node:crypto";
import { pool } from "../config/database";

export type InvoiceStatus =
  | "DRAFT"
  | "PENDING"
  | "PARTIAL"
  | "PAID"
  | "CANCELLED";

export interface InvoiceRow {
  id: string;
  customer_id: string;
  lead_id: string | null;
  invoice_number: string;
  total_amount: string;
  due_date: string | null;
  milestone_label: string | null;
  status: InvoiceStatus;
  created_at: Date;
}

export async function createInvoice(input: {
  customer_id: string;
  lead_id?: string | null;
  total_amount: number;
  due_date?: string | null;
  milestone_label?: string | null;
  status?: InvoiceStatus;
}): Promise<InvoiceRow> {
  const invoice_number = `INV-${randomUUID().slice(0, 8).toUpperCase()}`;
  const { rows } = await pool.query<InvoiceRow>(
    `INSERT INTO invoices (customer_id, lead_id, invoice_number, total_amount, due_date, milestone_label, status)
     VALUES ($1, $2, $3, $4, $5, $6, COALESCE($7, 'PENDING'))
     RETURNING id, customer_id, lead_id, invoice_number, total_amount::text, due_date::text, milestone_label, status, created_at`,
    [
      input.customer_id,
      input.lead_id ?? null,
      invoice_number,
      input.total_amount,
      input.due_date ?? null,
      input.milestone_label ?? null,
      input.status ?? null,
    ]
  );
  const row = rows[0];
  if (!row) throw new Error("Failed to create invoice");
  return row;
}

export async function listInvoices(limit = 100): Promise<InvoiceRow[]> {
  const { rows } = await pool.query<InvoiceRow>(
    `SELECT id, customer_id, lead_id, invoice_number, total_amount::text, due_date::text, milestone_label, status, created_at
     FROM invoices ORDER BY created_at DESC LIMIT $1`,
    [limit]
  );
  return rows;
}

export async function recalcInvoiceStatus(invoiceId: string): Promise<void> {
  const inv = await pool.query<{ total: string }>(
    `SELECT total_amount::text AS total FROM invoices WHERE id = $1`,
    [invoiceId]
  );
  const total = Number(inv.rows[0]?.total ?? 0);
  const paid = await pool.query<{ s: string }>(
    `SELECT COALESCE(SUM(amount), 0)::text AS s FROM payments WHERE invoice_id = $1`,
    [invoiceId]
  );
  const paidAmt = Number(paid.rows[0]?.s ?? 0);
  let status: InvoiceStatus = "PENDING";
  if (total <= 0) {
    status = paidAmt > 0 ? "PAID" : "PENDING";
  } else if (paidAmt <= 0) {
    status = "PENDING";
  } else if (paidAmt + 0.0001 < total) {
    status = "PARTIAL";
  } else {
    status = "PAID";
  }
  await pool.query(`UPDATE invoices SET status = $2 WHERE id = $1`, [
    invoiceId,
    status,
  ]);
}
