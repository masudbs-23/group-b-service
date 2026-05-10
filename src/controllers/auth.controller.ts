import type { Request, Response } from "express";
import bcrypt from "bcrypt";
import { z } from "zod";
import { HttpError } from "../middleware/errorHandler";
import { signAccessToken } from "../services/authToken.service";
import { env } from "../config/env";
import * as userModel from "../models/user.model";
import type { UserRole } from "../types/domain";

const registerBody = z.object({
  email: z.string().email(),
  full_name: z.string().min(1),
  password: z.string().min(8),
  invite_code: z.string().optional(),
  business_unit_id: z.string().uuid().nullable().optional(),
});

const loginBody = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function register(req: Request, res: Response): Promise<void> {
  const body = registerBody.parse(req.body);
  if (env.INVITE_CODE && body.invite_code !== env.INVITE_CODE) {
    throw new HttpError(403, "Invalid invite code");
  }

  const existing = await userModel.findUserAuthByEmail(body.email);
  if (existing) {
    throw new HttpError(409, "Email already registered");
  }

  const count = await userModel.countUsers();
  const role: UserRole = count === 0 ? "GROUP_ADMIN" : "SALES_EXECUTIVE";

  const password_hash = await bcrypt.hash(body.password, 10);
  const user = await userModel.createUser({
    email: body.email,
    full_name: body.full_name,
    role,
    business_unit_id: body.business_unit_id ?? null,
    password_hash,
  });

  const token = signAccessToken({
    userId: user.id,
    role: user.role,
    email: user.email,
  });

  res.status(201).json({ data: { user, token } });
}

export async function login(req: Request, res: Response): Promise<void> {
  const body = loginBody.parse(req.body);
  const user = await userModel.findUserAuthByEmail(body.email);
  if (!user?.password_hash) {
    throw new HttpError(401, "Invalid credentials");
  }
  const ok = await bcrypt.compare(body.password, user.password_hash);
  if (!ok) {
    throw new HttpError(401, "Invalid credentials");
  }

  const token = signAccessToken({
    userId: user.id,
    role: user.role,
    email: user.email,
  });

  res.json({
    data: {
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        role: user.role,
        business_unit_id: user.business_unit_id,
      },
      token,
    },
  });
}
