import type { Request, Response } from "express";
import { z } from "zod";
import { HttpError } from "../middleware/errorHandler";
import * as serviceContractModel from "../models/serviceContract.model";

const createBody = z.object({
  lead_id: z.string().uuid(),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  delivery_status: z.string().optional(),
  repeat_client: z.boolean().optional(),
  notes: z.string().nullable().optional(),
});

const patchBody = z.object({
  delivery_status: z.string().min(1),
});

export async function create(req: Request, res: Response): Promise<void> {
  const body = createBody.parse(req.body);
  const row = await serviceContractModel.createContract(body);
  res.status(201).json({ data: row });
}

export async function listByLead(req: Request, res: Response): Promise<void> {
  const rows = await serviceContractModel.listByLead(req.params.leadId as string);
  res.json({ data: rows });
}

export async function patchDelivery(req: Request, res: Response): Promise<void> {
  const body = patchBody.parse(req.body);
  const row = await serviceContractModel.updateDelivery(
    req.params.id as string,
    body.delivery_status
  );
  if (!row) throw new HttpError(404, "Contract not found");
  res.json({ data: row });
}
