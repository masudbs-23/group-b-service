import type { Request, Response } from "express";
import { z } from "zod";
import { HttpError } from "../middleware/errorHandler";
import * as invoiceModel from "../models/invoice.model";
import * as paymentModel from "../models/payment.model";
import * as refundModel from "../models/refund.model";

const invoiceBody = z.object({
  customer_id: z.string().uuid(),
  lead_id: z.string().uuid().nullable().optional(),
  total_amount: z.number().nonnegative(),
  due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  milestone_label: z.string().nullable().optional(),
});

const paymentBody = z.object({
  amount: z.number().positive(),
  method: z.string().nullable().optional(),
  is_partial: z.boolean().optional(),
});

const refundBody = z.object({
  payment_id: z.string().uuid().nullable().optional(),
  lead_id: z.string().uuid().nullable().optional(),
  amount: z.number().positive(),
  reason: z.string().nullable().optional(),
});

const refundStatusBody = z.object({
  status: z.enum(["REQUESTED", "APPROVED", "REJECTED", "COMPLETED"]),
});

export async function createInvoice(req: Request, res: Response): Promise<void> {
  const body = invoiceBody.parse(req.body);
  const row = await invoiceModel.createInvoice(body);
  res.status(201).json({ data: row });
}

export async function listInvoices(_req: Request, res: Response): Promise<void> {
  const rows = await invoiceModel.listInvoices(200);
  res.json({ data: rows });
}

export async function createPayment(req: Request, res: Response): Promise<void> {
  const body = paymentBody.parse(req.body);
  const row = await paymentModel.createPayment({
    invoice_id: req.params.invoiceId as string,
    ...body,
  });
  res.status(201).json({ data: row });
}

export async function listPayments(req: Request, res: Response): Promise<void> {
  const rows = await paymentModel.listByInvoice(req.params.invoiceId as string);
  res.json({ data: rows });
}

export async function createRefund(req: Request, res: Response): Promise<void> {
  const body = refundBody.parse(req.body);
  const row = await refundModel.createRefund(body);
  res.status(201).json({ data: row });
}

export async function listRefunds(_req: Request, res: Response): Promise<void> {
  const rows = await refundModel.listRefunds(200);
  res.json({ data: rows });
}

export async function patchRefundStatus(req: Request, res: Response): Promise<void> {
  const body = refundStatusBody.parse(req.body);
  const row = await refundModel.updateRefundStatus(
    req.params.id as string,
    body.status
  );
  if (!row) throw new HttpError(404, "Refund not found");
  res.json({ data: row });
}
