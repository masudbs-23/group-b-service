import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { HttpError } from "./errorHandler";
import type { UserRole } from "../types/domain";

interface JwtPayload {
  sub: string;
  role: UserRole;
  email: string;
}

export function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    next(new HttpError(401, "Missing or invalid Authorization header"));
    return;
  }
  const token = header.slice("Bearer ".length).trim();
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    req.auth = {
      userId: decoded.sub,
      role: decoded.role,
      email: decoded.email,
    };
    next();
  } catch {
    next(new HttpError(401, "Invalid or expired token"));
  }
}

export function requireRoles(...allowed: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.auth) {
      next(new HttpError(401, "Unauthorized"));
      return;
    }
    if (!allowed.includes(req.auth.role)) {
      next(new HttpError(403, "Insufficient role"));
      return;
    }
    next();
  };
}
