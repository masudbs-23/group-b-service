import type { Request, Response } from "express";
import bcrypt from "bcrypt";
import { z } from "zod";
import { HttpError } from "../middleware/errorHandler";
import * as userModel from "../models/user.model";
import type { UserRole } from "../types/domain";

const createBody = z.object({
  email: z.string().email(),
  full_name: z.string().min(1),
  password: z.string().min(8).optional(),
  role: z
    .enum([
      "GROUP_ADMIN",
      "BUSINESS_UNIT_HEAD",
      "TEAM_MANAGER",
      "SALES_EXECUTIVE",
    ])
    .optional(),
  business_unit_id: z.string().uuid().nullable().optional(),
});

export async function create(req: Request, res: Response): Promise<void> {
  const body = createBody.parse(req.body);
  const password_hash = body.password
    ? await bcrypt.hash(body.password, 10)
    : null;
  const user = await userModel.createUser({
    email: body.email,
    full_name: body.full_name,
    role: body.role as UserRole | undefined,
    business_unit_id: body.business_unit_id,
    password_hash,
  });
  res.status(201).json({ data: user });
}

export async function getById(req: Request, res: Response): Promise<void> {
  const user = await userModel.findUserById(req.params.id as string);
  if (!user) throw new HttpError(404, "User not found");
  res.json({ data: user });
}

export async function list(req: Request, res: Response): Promise<void> {
  const buId = req.query.business_unit_id as string | undefined;
  if (buId) {
    const users = await userModel.listUsersByBusinessUnit(buId);
    res.json({ data: users });
    return;
  }
  const limit = req.query.limit
    ? z.coerce.number().int().min(1).max(500).parse(req.query.limit)
    : 100;
  const users = await userModel.listUsers(limit);
  res.json({ data: users });
}
