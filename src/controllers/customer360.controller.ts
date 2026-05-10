import type { Request, Response } from "express";
import { HttpError } from "../middleware/errorHandler";
import * as customerModel from "../models/customer.model";
import * as interactionModel from "../models/customerInteraction.model";

export async function get360(req: Request, res: Response): Promise<void> {
  const id = req.params.id as string;
  const customer = await customerModel.findCustomerById(id);
  if (!customer) throw new HttpError(404, "Customer not found");
  const [leads, interactions] = await Promise.all([
    customerModel.listLeadsForCustomer(id),
    interactionModel.listByCustomer(id),
  ]);
  res.json({ data: { customer, leads, interactions } });
}
