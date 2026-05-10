import type { Request, Response } from "express";
import { z } from "zod";
import { HttpError } from "../middleware/errorHandler";
import * as leadModel from "../models/lead.model";
import type { LeadStage } from "../types/domain";

const createBody = z.object({
  business_unit_id: z.string().uuid(),
  customer_id: z.string().uuid().nullable().optional(),
  assigned_user_id: z.string().uuid().nullable().optional(),
  title: z.string().min(1),
  stage: z
    .enum(["NEW", "QUALIFIED", "IN_PROGRESS", "WON", "LOST"])
    .optional(),
  vertical_stage: z.string().nullable().optional(),
  estimated_value: z.number().nonnegative().nullable().optional(),
  intake_term: z.string().nullable().optional(),
  country: z.string().nullable().optional(),
  program: z.string().nullable().optional(),
  university: z.string().nullable().optional(),
  drop_off_reason: z.string().nullable().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

const listQuery = z.object({
  business_unit_id: z.string().uuid().optional(),
  stage: z.enum(["NEW", "QUALIFIED", "IN_PROGRESS", "WON", "LOST"]).optional(),
  vertical_stage: z.string().optional(),
  intake_term: z.string().optional(),
  assigned_user_id: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(200).optional(),
});

const patchStageBody = z.object({
  stage: z.enum(["NEW", "QUALIFIED", "IN_PROGRESS", "WON", "LOST"]),
  drop_off_reason: z.string().nullable().optional(),
});

const verticalBody = z.object({
  vertical_stage: z.string().min(1),
  note: z.string().nullable().optional(),
  drop_off_reason: z.string().nullable().optional(),
});

const transferBody = z.object({
  to_business_unit_id: z.string().uuid(),
  title: z.string().optional(),
  assigned_user_id: z.string().uuid().nullable().optional(),
  reason: z.string().nullable().optional(),
});

export async function create(req: Request, res: Response): Promise<void> {
  const body = createBody.parse(req.body);
  const lead = await leadModel.createLead({
    ...body,
    stage: body.stage as LeadStage | undefined,
  });
  res.status(201).json({ data: lead });
}

export async function list(req: Request, res: Response): Promise<void> {
  const q = listQuery.parse(req.query);
  const leads = await leadModel.listLeads({
    business_unit_id: q.business_unit_id,
    stage: q.stage as LeadStage | undefined,
    vertical_stage: q.vertical_stage,
    intake_term: q.intake_term,
    assigned_user_id: q.assigned_user_id,
    limit: q.limit,
  });
  res.json({ data: leads });
}

export async function getById(req: Request, res: Response): Promise<void> {
  const lead = await leadModel.findLeadById(req.params.id as string);
  if (!lead) throw new HttpError(404, "Lead not found");
  res.json({ data: lead });
}

export async function updateStage(req: Request, res: Response): Promise<void> {
  const body = patchStageBody.parse(req.body);
  const lead = await leadModel.updateLeadStage(
    req.params.id as string,
    body.stage as LeadStage,
    body.drop_off_reason
  );
  if (!lead) throw new HttpError(404, "Lead not found");
  res.json({ data: lead });
}

export async function updateVerticalStage(
  req: Request,
  res: Response
): Promise<void> {
  const body = verticalBody.parse(req.body);
  const actor = req.auth?.userId ?? null;
  const lead = await leadModel.updateLeadVerticalStage(
    req.params.id as string,
    body.vertical_stage,
    actor,
    body.note ?? null,
    body.drop_off_reason ?? null
  );
  if (!lead) throw new HttpError(404, "Lead not found");
  res.json({ data: lead });
}

export async function transfer(req: Request, res: Response): Promise<void> {
  const body = transferBody.parse(req.body);
  const createdBy = req.auth?.userId ?? null;
  const result = await leadModel.transferLeadToBusinessUnit({
    fromLeadId: req.params.id as string,
    toBusinessUnitId: body.to_business_unit_id,
    title: body.title,
    assigned_user_id: body.assigned_user_id,
    reason: body.reason,
    createdByUserId: createdBy,
  });
  res.status(201).json({ data: result });
}
