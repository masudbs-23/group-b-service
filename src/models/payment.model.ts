import { pool } from "../config/database";
import * as invoiceModel from "./invoice.model";

export interface PaymentRow {
  id: string;
  invoice_id: string;
  amount: string;
  paid_at: Date;
  method: string | null;
  is_partial: boolean;
}

export async function createPayment(input: {
  invoice_id: string;
  amount: number;
  method?: string | null;
  is_partial?: boolean;
}): Promise<PaymentRow> {
  const { rows } = await pool.query<PaymentRow>(
    `INSERT INTO payments (invoice_id, amount, method, is_partial)
     VALUES ($1, $2, $3, COALESCE($4, false))
     RETURNING id, invoice_id, amount::text, paid_at, method, is_partial`,
    [
      input.invoice_id,
      input.amount,
      input.method ?? null,
      input.is_partial ?? false,
    ]
  );
  const row = rows[0];
  if (!row) throw new Error("Failed to create payment");
  await invoiceModel.recalcInvoiceStatus(input.invoice_id);
  return row;
}

export async function listByInvoice(invoiceId: string): Promise<PaymentRow[]> {
  const { rows } = await pool.query<PaymentRow>(
    `SELECT id, invoice_id, amount::text, paid_at, method, is_partial
     FROM payments WHERE invoice_id = $1 ORDER BY paid_at`,
    [invoiceId]
  );
  return rows;
}
