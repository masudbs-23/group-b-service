import type { Request, Response } from "express";
import { z } from "zod";
import { HttpError } from "../middleware/errorHandler";
import * as commissionModel from "../models/commission.model";

const createBody = z.object({
  user_id: z.string().uuid(),
  lead_id: z.string().uuid().nullable().optional(),
  order_id: z.string().uuid().nullable().optional(),
  amount: z.number().nonnegative(),
  rule_label: z.string().nullable().optional(),
});

const splitBody = z.object({
  party_name: z.string().min(1),
  percent_share: z.number().nonnegative(),
  amount: z.number().nonnegative(),
});

const statusBody = z.object({
  status: z.enum(["PENDING", "APPROVED", "PAID"]),
});

export async function create(req: Request, res: Response): Promise<void> {
  const body = createBody.parse(req.body);
  const row = await commissionModel.createCommission(body);
  res.status(201).json({ data: row });
}

export async function list(_req: Request, res: Response): Promise<void> {
  const rows = await commissionModel.listCommissions(300);
  res.json({ data: rows });
}

export async function addSplit(req: Request, res: Response): Promise<void> {
  const body = splitBody.parse(req.body);
  await commissionModel.addRevenueSplit({
    commission_id: req.params.id as string,
    ...body,
  });
  res.status(204).end();
}

export async function patchStatus(req: Request, res: Response): Promise<void> {
  const body = statusBody.parse(req.body);
  const row = await commissionModel.updateCommissionStatus(
    req.params.id as string,
    body.status
  );
  if (!row) throw new HttpError(404, "Commission not found");
  res.json({ data: row });
}
