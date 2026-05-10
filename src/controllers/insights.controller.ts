import type { Request, Response } from "express";
import * as dashboardModel from "../models/dashboard.model";
import * as insightsModel from "../models/insights.model";
import * as leadModel from "../models/lead.model";

export async function lowStock(_req: Request, res: Response): Promise<void> {
  const rows = await insightsModel.listLowStockProducts();
  res.json({ data: rows });
}

export async function fastMoving(req: Request, res: Response): Promise<void> {
  const days = req.query.days ? Number(req.query.days) : 30;
  const rows = await insightsModel.listFastMovingProducts(
    Number.isFinite(days) ? days : 30,
    15
  );
  res.json({ data: rows });
}

export async function margins(_req: Request, res: Response): Promise<void> {
  const rows = await dashboardModel.getProductMarginLeaders(25);
  res.json({ data: rows });
}

export async function counselorConversion(
  _req: Request,
  res: Response
): Promise<void> {
  const rows = await leadModel.counselorConversionStats();
  res.json({ data: rows });
}
