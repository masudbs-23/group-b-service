import type { Request, Response } from "express";
import { z } from "zod";
import { HttpError } from "../middleware/errorHandler";
import * as leadModel from "../models/lead.model";
import * as pipelineStageModel from "../models/pipelineStage.model";
import type { LeadRow } from "../types/domain";

const assignBody = z.object({
  business_unit_id: z.string().uuid(),
  assign_user_id: z.string().uuid(),
  limit: z.number().int().min(1).max(200).optional(),
});

export async function assignUnassignedLeads(
  req: Request,
  res: Response
): Promise<void> {
  const body = assignBody.parse(req.body);
  const leads = await leadModel.listLeads({
    business_unit_id: body.business_unit_id,
    limit: body.limit ?? 50,
  });
  const unassigned = leads.filter((l) => !l.assigned_user_id);
  const updated: LeadRow[] = [];
  for (const l of unassigned) {
    const row = await leadModel.updateLeadAssignee(l.id, body.assign_user_id);
    if (row) updated.push(row);
  }
  res.json({
    data: {
      message:
        "Rule-based auto-assign executed (MVP: assign all unassigned in BU).",
      updated_count: updated.length,
    },
  });
}

export async function nextBestAction(req: Request, res: Response): Promise<void> {
  const lead = await leadModel.findLeadById(req.params.leadId as string);
  if (!lead) throw new HttpError(404, "Lead not found");
  const stages = await pipelineStageModel.listStagesForBusinessUnit(
    lead.business_unit_id
  );
  const current = stages.find((s) => s.stage_key === lead.vertical_stage);
  const next = stages.find((s) => s.sort_order > (current?.sort_order ?? -1));
  res.json({
    data: {
      lead_id: lead.id,
      current_vertical_stage: lead.vertical_stage,
      suggested_next_stage: next?.stage_key ?? null,
      rationale:
        "Heuristic suggestion based on pipeline ordering (replace with ML later).",
    },
  });
}
