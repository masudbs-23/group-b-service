import type { Request, Response } from "express";
import { z } from "zod";
import * as pipelineStageModel from "../models/pipelineStage.model";

export async function list(req: Request, res: Response): Promise<void> {
  const q = z
    .object({ business_unit_id: z.string().uuid() })
    .parse(req.query);
  const stages = await pipelineStageModel.listStagesForBusinessUnit(
    q.business_unit_id
  );
  res.json({ data: stages });
}
