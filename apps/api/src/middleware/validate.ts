import type { NextFunction, Request, Response } from "express";
import { ZodSchema } from "zod";
import { AppError } from "../lib/errors.js";

export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return next(new AppError("Invalid request body", 400, "VALIDATION_ERROR"));
    }
    req.body = result.data as unknown as Request["body"];
    return next();
  };
}

export function validateQuery<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      return next(new AppError("Invalid query parameters", 400, "VALIDATION_ERROR"));
    }
    req.query = result.data as unknown as Request["query"];
    return next();
  };
}

export function validateParams<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.params);
    if (!result.success) {
      return next(new AppError("Invalid route parameters", 400, "VALIDATION_ERROR"));
    }
    req.params = result.data as unknown as Request["params"];
    return next();
  };
}
