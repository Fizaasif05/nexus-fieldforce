import type { Request, Response, NextFunction } from "express";
import { AppError } from "../lib/errors.js";
import { verifyAccessToken } from "../lib/jwt.js";
import type { Role } from "@nexus/shared-types";

export interface AuthUser {
  id: string;
  userId: string;
  role: Role;
  distributorId?: string | null;
}

export type AuthedRequest = Request & { user?: AuthUser };

export function requireAuth(req: AuthedRequest, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  const qToken = typeof req.query.token === "string" ? req.query.token : null;
  const token = header?.startsWith("Bearer ") ? header.slice(7) : qToken;
  if (!token) return next(new AppError("Unauthorized", 401, "UNAUTHORIZED"));
  try {
    const payload = verifyAccessToken(token);
    const id = payload.sub;
    req.user = { id, userId: id, role: payload.role, distributorId: payload.distributorId ?? null };
    return next();
  } catch {
    return next(new AppError("Unauthorized", 401, "UNAUTHORIZED"));
  }
}

export function requireRole(...roles: Role[]) {
  return (req: AuthedRequest, _res: Response, next: NextFunction) => {
    if (!req.user) return next(new AppError("Unauthorized", 401, "UNAUTHORIZED"));
    if (!roles.includes(req.user.role)) {
      return next(new AppError("Forbidden", 403, "FORBIDDEN"));
    }
    return next();
  };
}
