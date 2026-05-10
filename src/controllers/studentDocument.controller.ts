import type { Request, Response } from "express";
import { z } from "zod";
import { HttpError } from "../middleware/errorHandler";
import * as studentDocumentModel from "../models/studentDocument.model";

const createBody = z.object({
  doc_type: z.string().min(1),
  received: z.boolean().optional(),
  notes: z.string().nullable().optional(),
});

const patchBody = z.object({
  received: z.boolean().optional(),
  notes: z.string().nullable().optional(),
});

export async function list(req: Request, res: Response): Promise<void> {
  const leadId = req.params.leadId as string;
  const docs = await studentDocumentModel.listByLead(leadId);
  res.json({ data: docs });
}

export async function create(req: Request, res: Response): Promise<void> {
  const leadId = req.params.leadId as string;
  const body = createBody.parse(req.body);
  const doc = await studentDocumentModel.createDoc({
    lead_id: leadId,
    ...body,
  });
  res.status(201).json({ data: doc });
}

export async function patch(req: Request, res: Response): Promise<void> {
  const body = patchBody.parse(req.body);
  const doc = await studentDocumentModel.updateDoc(req.params.id as string, body);
  if (!doc) throw new HttpError(404, "Document not found");
  res.json({ data: doc });
}
