import type { Request, Response } from "express";
import * as businessUnitModel from "../models/businessUnit.model";

export async function list(_req: Request, res: Response): Promise<void> {
  const units = await businessUnitModel.findAllBusinessUnits();
  res.json({ data: units });
}
