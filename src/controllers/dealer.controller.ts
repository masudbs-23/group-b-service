import type { Request, Response } from "express";
import { z } from "zod";
import * as dealerModel from "../models/dealer.model";

const createBody = z.object({
  name: z.string().min(1),
  region: z.string().nullable().optional(),
  contact_email: z.string().email().nullable().optional(),
  contact_phone: z.string().nullable().optional(),
});

export async function create(req: Request, res: Response): Promise<void> {
  const body = createBody.parse(req.body);
  const row = await dealerModel.createDealer(body);
  res.status(201).json({ data: row });
}

export async function list(_req: Request, res: Response): Promise<void> {
  const rows = await dealerModel.listDealers(300);
  res.json({ data: rows });
}
