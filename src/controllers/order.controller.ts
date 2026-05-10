import type { Request, Response } from "express";
import { z } from "zod";
import { HttpError } from "../middleware/errorHandler";
import * as orderModel from "../models/order.model";

const createBody = z.object({
  customer_id: z.string().uuid(),
  dealer_id: z.string().uuid().nullable().optional(),
  lead_id: z.string().uuid().nullable().optional(),
  lines: z
    .array(
      z.object({
        product_id: z.string().uuid(),
        qty: z.number().int().positive(),
        unit_price: z.number().nonnegative(),
      })
    )
    .min(1),
});

const statusBody = z.object({
  status: z.enum([
    "PENDING",
    "CONFIRMED",
    "SHIPPED",
    "DELIVERED",
    "CANCELLED",
  ]),
});

export async function create(req: Request, res: Response): Promise<void> {
  const body = createBody.parse(req.body);
  const result = await orderModel.createOrderWithLines(body);
  res.status(201).json({ data: result });
}

export async function getById(req: Request, res: Response): Promise<void> {
  const row = await orderModel.getOrderWithLines(req.params.id as string);
  if (!row) throw new HttpError(404, "Order not found");
  res.json({ data: row });
}

export async function patchStatus(req: Request, res: Response): Promise<void> {
  const body = statusBody.parse(req.body);
  const row = await orderModel.updateOrderStatus(
    req.params.id as string,
    body.status
  );
  if (!row) throw new HttpError(404, "Order not found");
  res.json({ data: row });
}
