import type { Request, Response } from "express";
import { z } from "zod";
import * as inventoryModel from "../models/inventory.model";

const movementBody = z.object({
  product_id: z.string().uuid(),
  qty_delta: z.number().int(),
  reason: z.string().min(1),
  ref_type: z.string().nullable().optional(),
  ref_id: z.string().uuid().nullable().optional(),
});

export async function postMovement(req: Request, res: Response): Promise<void> {
  const body = movementBody.parse(req.body);
  const row = await inventoryModel.applyMovement(body);
  res.status(201).json({ data: row });
}

export async function listMovements(req: Request, res: Response): Promise<void> {
  const rows = await inventoryModel.listMovements(
    req.params.productId as string,
    200
  );
  res.json({ data: rows });
}
