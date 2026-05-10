import type { Request, Response } from "express";
import { z } from "zod";
import { HttpError } from "../middleware/errorHandler";
import * as notificationModel from "../models/notification.model";
import * as salesTargetModel from "../models/salesTarget.model";
import type { TargetStatus } from "../types/domain";

const createBody = z.object({
  user_id: z.string().uuid(),
  business_unit_id: z.string().uuid().nullable().optional(),
  period_start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  period_end: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  revenue_target: z.number().nonnegative().nullable().optional(),
  units_target: z.number().int().nonnegative().nullable().optional(),
  conversion_target_pct: z.number().min(0).max(100).nullable().optional(),
  status: z
    .enum([
      "DRAFT",
      "PENDING_APPROVAL",
      "APPROVED",
      "NEEDS_REVISION",
      "LOCKED",
    ])
    .optional(),
});

const patchStatusBody = z.object({
  status: z.enum([
    "DRAFT",
    "PENDING_APPROVAL",
    "APPROVED",
    "NEEDS_REVISION",
    "LOCKED",
  ]),
  supervisor_comment: z.string().nullable().optional(),
});

const resubmitBody = z.object({
  revenue_target: z.number().nonnegative().nullable().optional(),
  units_target: z.number().int().nonnegative().nullable().optional(),
  conversion_target_pct: z.number().min(0).max(100).nullable().optional(),
});

export async function create(req: Request, res: Response): Promise<void> {
  const body = createBody.parse(req.body);
  const target = await salesTargetModel.createSalesTarget({
    ...body,
    status: body.status as TargetStatus | undefined,
  });
  if (target.status === "PENDING_APPROVAL") {
    await notificationModel.createNotification({
      user_id: target.user_id,
      category: "TARGET_SUBMITTED",
      title: "Target submitted",
      body: "Your monthly target is pending supervisor approval.",
      metadata: { target_id: target.id },
    });
  }
  res.status(201).json({ data: target });
}

export async function updateStatus(req: Request, res: Response): Promise<void> {
  const body = patchStatusBody.parse(req.body);
  const before = await salesTargetModel.findSalesTargetById(
    req.params.id as string
  );
  const target = await salesTargetModel.updateTargetStatus(
    req.params.id as string,
    body.status as TargetStatus,
    body.supervisor_comment
  );
  if (!target) throw new HttpError(404, "Sales target not found");

  if (before && target.status !== before.status) {
    if (target.status === "APPROVED") {
      await notificationModel.createNotification({
        user_id: target.user_id,
        category: "TARGET_APPROVED",
        title: "Target approved",
        body: "Your target has been approved and is now tracked on dashboards.",
        metadata: { target_id: target.id },
      });
    } else if (target.status === "NEEDS_REVISION") {
      await notificationModel.createNotification({
        user_id: target.user_id,
        category: "TARGET_REVISION",
        title: "Target needs revision",
        body:
          body.supervisor_comment?.trim() ||
          "Supervisor requested changes to your target.",
        metadata: { target_id: target.id },
      });
    }
  }

  res.json({ data: target });
}

export async function resubmit(req: Request, res: Response): Promise<void> {
  const body = resubmitBody.parse(req.body);
  const id = req.params.id as string;
  const existing = await salesTargetModel.findSalesTargetById(id);
  if (!existing) throw new HttpError(404, "Sales target not found");
  const authId = req.auth?.userId;
  const role = req.auth?.role;
  if (
    authId !== existing.user_id &&
    role !== "GROUP_ADMIN" &&
    role !== "BUSINESS_UNIT_HEAD"
  ) {
    throw new HttpError(403, "You can only resubmit your own targets");
  }
  const target = await salesTargetModel.resubmitTargetAfterRevision({
    id,
    ...body,
  });
  if (!target) {
    throw new HttpError(400, "Target is not in NEEDS_REVISION state");
  }
  await notificationModel.createNotification({
    user_id: target.user_id,
    category: "TARGET_SUBMITTED",
    title: "Target re-submitted",
    body: "A revised target was submitted for approval.",
    metadata: { target_id: target.id },
  });
  res.json({ data: target });
}

export async function listForUser(req: Request, res: Response): Promise<void> {
  const targets = await salesTargetModel.listTargetsForUser(
    req.params.userId as string
  );
  res.json({ data: targets });
}
