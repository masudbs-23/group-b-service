import type { Request, Response } from "express";
import { z } from "zod";
import * as interactionModel from "../models/customerInteraction.model";

const createBody = z.object({
  customer_id: z.string().uuid(),
  lead_id: z.string().uuid().nullable().optional(),
  channel: z.string().optional(),
  body: z.string().min(1),
  voice_note_url: z.string().nullable().optional(),
  location: z.record(z.string(), z.unknown()).nullable().optional(),
});

export async function create(req: Request, res: Response): Promise<void> {
  const body = createBody.parse(req.body);
  const userId = req.auth?.userId ?? null;
  const row = await interactionModel.createInteraction({
    customer_id: body.customer_id,
    user_id: userId,
    lead_id: body.lead_id,
    channel: body.channel,
    body: body.body,
    voice_note_url: body.voice_note_url,
    location: body.location,
  });
  res.status(201).json({ data: row });
}
