import type { Request, Response } from "express";
import { z } from "zod";
import { HttpError } from "../middleware/errorHandler";
import * as approvalModel from "../models/approval.model";
import type { ApprovalType } from "../models/approval.model";

const createBody = z.object({
  type: z.enum(["DISCOUNT", "SPECIAL_PRICING", "COMMISSION_VALIDATION"]),
  payload: z.record(z.string(), z.unknown()).optional(),
});

const decideBody = z.object({
  status: z.enum(["APPROVED", "REJECTED"]),
  comment: z.string().nullable().optional(),
});

export async function create(req: Request, res: Response): Promise<void> {
  const body = createBody.parse(req.body);
  const requesterId = req.auth?.userId;
  if (!requesterId) throw new HttpError(401, "Unauthorized");
  const row = await approvalModel.createApproval({
    type: body.type as ApprovalType,
    requester_id: requesterId,
    payload: body.payload,
  });
  res.status(201).json({ data: row });
}

export async function listPending(_req: Request, res: Response): Promise<void> {
  const rows = await approvalModel.listPendingApprovals();
  res.json({ data: rows });
}

export async function decide(req: Request, res: Response): Promise<void> {
  const body = decideBody.parse(req.body);
  const approverId = req.auth?.userId;
  if (!approverId) throw new HttpError(401, "Unauthorized");
  const row = await approvalModel.decideApproval({
    id: req.params.id as string,
    approver_id: approverId,
    status: body.status,
    comment: body.comment,
  });
  if (!row) throw new HttpError(404, "Approval not found or already decided");
  res.json({ data: row });
}
