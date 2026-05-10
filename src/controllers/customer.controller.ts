import type { Request, Response } from "express";
import { z } from "zod";
import { HttpError } from "../middleware/errorHandler";
import * as customerModel from "../models/customer.model";

const createBody = z.object({
  display_name: z.string().min(1),
  email: z.string().email().optional().nullable(),
  phone: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export async function create(req: Request, res: Response): Promise<void> {
  const body = createBody.parse(req.body);
  const customer = await customerModel.createCustomer(body);
  res.status(201).json({ data: customer });
}

export async function list(req: Request, res: Response): Promise<void> {
  const limit = req.query.limit
    ? z.coerce.number().int().min(1).max(200).parse(req.query.limit)
    : 50;
  const customers = await customerModel.listCustomers(limit);
  res.json({ data: customers });
}

export async function getById(req: Request, res: Response): Promise<void> {
  const customer = await customerModel.findCustomerById(
    req.params.id as string
  );
  if (!customer) throw new HttpError(404, "Customer not found");
  res.json({ data: customer });
}
