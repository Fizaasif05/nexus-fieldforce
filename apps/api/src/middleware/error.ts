import type { NextFunction, Request, Response } from "express";
import { AppError } from "../lib/errors.js";
import { env } from "../config/env.js";
import { logger } from "../lib/logger.js";

export function notFoundHandler(_req: Request, _res: Response, next: NextFunction) {
  next(new AppError("Route not found", 404, "NOT_FOUND"));
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  const isAppError = err instanceof AppError;
  const statusCode = isAppError ? err.statusCode : 500;
  const code = isAppError ? err.code : "INTERNAL_ERROR";
  const message = isAppError ? err.message : "Internal server error";

  // Log full error server-side (redacted by logger config). Never expose stack to client.
  if (!isAppError || statusCode >= 500) {
    logger.error({ err }, "Unhandled error");
  } else {
    logger.warn({ code, statusCode, message }, "Request error");
  }

  const payload = {
    success: false as const,
    message: env.NODE_ENV === "production" && !isAppError ? "Internal server error" : message,
    code,
  };

  res.status(statusCode).json(payload);
}
