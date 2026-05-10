import type { Request, Response } from "express";
import { z } from "zod";
import { HttpError } from "../middleware/errorHandler";
import * as hrCaseModel from "../models/hrCase.model";
import * as notificationModel from "../models/notification.model";
import * as performanceReviewModel from "../models/performanceReview.model";
import * as salesTargetModel from "../models/salesTarget.model";
import * as settingsModel from "../models/settings.model";
import * as targetProgressModel from "../models/targetProgress.model";

const progressBody = z.object({
  sales_target_id: z.string().uuid(),
  snapshot_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  revenue_achieved: z.number().nonnegative().optional(),
  units_achieved: z.number().int().nonnegative().optional(),
  conversion_pct: z.number().min(0).max(100).nullable().optional(),
});

const evaluateBody = z.object({
  user_id: z.string().uuid(),
  sales_target_id: z.string().uuid(),
  period_month: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  underperform_reason: z.string().nullable().optional(),
});

const hrBody = z.object({
  user_id: z.string().uuid(),
  notes: z.string().nullable().optional(),
});

const hrPatchBody = z.object({
  status: z.enum(["OPEN", "IN_PROGRESS", "CLOSED", "REPLACED"]).optional(),
  replacement_user_id: z.string().uuid().nullable().optional(),
  notes: z.string().nullable().optional(),
});

export async function postProgress(req: Request, res: Response): Promise<void> {
  const body = progressBody.parse(req.body);
  const row = await targetProgressModel.upsertSnapshot(body);
  res.status(201).json({ data: row });
}

export async function postEvaluate(req: Request, res: Response): Promise<void> {
  const body = evaluateBody.parse(req.body);
  const settings = await settingsModel.getOrganizationSettings();
  const target = await salesTargetModel.findSalesTargetById(body.sales_target_id);
  if (!target || target.user_id !== body.user_id) {
    throw new HttpError(400, "Target does not belong to user");
  }
  const revenueTarget = Number(target.revenue_target ?? 0);
  const achieved = await targetProgressModel.sumRevenueForTargetInMonth(
    body.sales_target_id,
    body.period_month
  );
  const achievement_pct =
    revenueTarget > 0 ? (achieved / revenueTarget) * 100 : 0;

  const safeMin = Number(settings.band_safe_min_pct);
  const riskMin = Number(settings.band_risk_min_pct);
  const threshold = Number(settings.min_performance_threshold_pct);

  const review = await performanceReviewModel.upsertMonthlyReview({
    user_id: body.user_id,
    period_month: body.period_month,
    achievement_pct,
    safe_min: safeMin,
    risk_min: riskMin,
    threshold,
    underperform_reason: body.underperform_reason ?? null,
  });

  if (review.warning_state === "REPLACEMENT_PENDING") {
    await notificationModel.createNotification({
      user_id: body.user_id,
      category: "REPLACEMENT_TRIGGERED",
      title: "Performance escalation",
      body: "Supervisor / HR action may be required for replacement workflow.",
      metadata: { review_id: review.id },
    });
  }

  res.json({ data: review });
}

export async function listReviews(req: Request, res: Response): Promise<void> {
  const rows = await performanceReviewModel.listReviewsForUser(
    req.params.userId as string
  );
  res.json({ data: rows });
}

export async function postHrCase(req: Request, res: Response): Promise<void> {
  const body = hrBody.parse(req.body);
  const initiatedBy = req.auth?.userId ?? null;
  const row = await hrCaseModel.createHrCase({
    user_id: body.user_id,
    initiated_by: initiatedBy,
    notes: body.notes ?? null,
  });
  res.status(201).json({ data: row });
}

export async function listHrCases(_req: Request, res: Response): Promise<void> {
  const rows = await hrCaseModel.listHrCases(200);
  res.json({ data: rows });
}

export async function patchHrCase(req: Request, res: Response): Promise<void> {
  const body = hrPatchBody.parse(req.body);
  const row = await hrCaseModel.updateHrCase({
    id: req.params.id as string,
    status: body.status,
    replacement_user_id: body.replacement_user_id,
    notes: body.notes,
  });
  if (!row) throw new HttpError(404, "HR case not found");
  res.json({ data: row });
}
