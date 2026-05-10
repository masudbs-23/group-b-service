import jwt from "jsonwebtoken";
import { env } from "../config/env";
import type { UserRole } from "../types/domain";

export function signAccessToken(input: {
  userId: string;
  role: UserRole;
  email: string;
}): string {
  const payload = {
    sub: input.userId,
    role: input.role,
    email: input.email,
  };
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: "7d" });
}
