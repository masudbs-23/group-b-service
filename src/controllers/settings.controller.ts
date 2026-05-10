import type { Request, Response } from "express";
import { z } from "zod";
import * as settingsModel from "../models/settings.model";

const patchBody = z.object({
  min_performance_threshold_pct: z.number().min(0).max(100).optional(),
  band_safe_min_pct: z.number().min(0).max(100).optional(),
  band_risk_min_pct: z.number().min(0).max(100).optional(),
});

export async function get(_req: Request, res: Response): Promise<void> {
  const row = await settingsModel.getOrganizationSettings();
  res.json({ data: row });
}

export async function patch(req: Request, res: Response): Promise<void> {
  const body = patchBody.parse(req.body);
  const row = await settingsModel.updateOrganizationSettings(body);
  res.json({ data: row });
}
