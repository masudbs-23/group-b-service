import type { Request, Response } from "express";
import { z } from "zod";
import { HttpError } from "../middleware/errorHandler";
import * as notificationModel from "../models/notification.model";
import type { NotificationCategory } from "../models/notification.model";

const listQuery = z.object({
  unread_only: z.enum(["true", "false"]).optional(),
});

export async function listMine(req: Request, res: Response): Promise<void> {
  const userId = req.auth?.userId;
  if (!userId) throw new HttpError(401, "Unauthorized");
  const q = listQuery.parse(req.query);
  const rows = await notificationModel.listForUser(
    userId,
    q.unread_only === "true",
    200
  );
  res.json({ data: rows });
}

export async function markRead(req: Request, res: Response): Promise<void> {
  const userId = req.auth?.userId;
  if (!userId) throw new HttpError(401, "Unauthorized");
  const ok = await notificationModel.markRead(req.params.id as string, userId);
  if (!ok) throw new HttpError(404, "Notification not found");
  res.status(204).end();
}

const createBody = z.object({
  user_id: z.string().uuid(),
  category: z
    .enum([
      "TARGET_SUBMITTED",
      "TARGET_APPROVED",
      "TARGET_REVISION",
      "PERFORMANCE_WARNING",
      "PERFORMANCE_FINAL",
      "REPLACEMENT_TRIGGERED",
      "STOCK_ALERT",
      "GENERIC",
    ])
    .optional(),
  title: z.string().min(1),
  body: z.string().min(1),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export async function create(req: Request, res: Response): Promise<void> {
  const body = createBody.parse(req.body);
  const row = await notificationModel.createNotification({
    user_id: body.user_id,
    category: body.category as NotificationCategory | undefined,
    title: body.title,
    body: body.body,
    metadata: body.metadata,
  });
  res.status(201).json({ data: row });
}
