import type { Request, Response } from "express";
import { z } from "zod";
import { HttpError } from "../middleware/errorHandler";
import * as productModel from "../models/product.model";

const createBody = z.object({
  sku: z.string().min(1),
  name: z.string().min(1),
  cost_price: z.number().nonnegative().optional(),
  sale_price: z.number().nonnegative().optional(),
  reorder_level_qty: z.number().int().nonnegative().optional(),
  stock_qty: z.number().int().optional(),
});

export async function create(req: Request, res: Response): Promise<void> {
  const body = createBody.parse(req.body);
  const row = await productModel.createProduct(body);
  res.status(201).json({ data: row });
}

export async function list(_req: Request, res: Response): Promise<void> {
  const rows = await productModel.listProducts(300);
  res.json({ data: rows });
}

export async function getById(req: Request, res: Response): Promise<void> {
  const row = await productModel.findProductById(req.params.id as string);
  if (!row) throw new HttpError(404, "Product not found");
  res.json({ data: row });
}
