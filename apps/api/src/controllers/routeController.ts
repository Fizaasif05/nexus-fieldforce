import type { Response } from "express";
import type { AuthedRequest } from "../middleware/auth.js";
import { AppError } from "../lib/errors.js";
import { createRoute, deleteRoute, getMyRouteForDate, listRoutesForManager } from "../services/routeService.js";
import type { z } from "zod";
import type { routeDateQuerySchema } from "../schemas/route.js";

type RouteDateQuery = z.infer<typeof routeDateQuerySchema>;

export async function createRouteHandler(req: AuthedRequest, res: Response) {
  if (!req.user) throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
  const route = await createRoute(req.body, req.user);
  res.status(201).json({ success: true, data: { route } });
}

export async function myTodayRouteHandler(req: AuthedRequest, res: Response) {
  if (!req.user) throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
  const { date } = req.query as unknown as RouteDateQuery;
  const route = await getMyRouteForDate(req.user, date);
  res.status(200).json({ success: true, data: { route } });
}

export async function listRoutesHandler(req: AuthedRequest, res: Response) {
  if (!req.user) throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
  const { date } = req.query as unknown as RouteDateQuery;
  const routes = await listRoutesForManager(req.user, date);
  res.status(200).json({ success: true, data: { routes } });
}

export async function deleteRouteHandler(req: AuthedRequest, res: Response) {
  if (!req.user) throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
  const id = String(req.params.id || "");
  await deleteRoute(id, req.user);
  res.status(200).json({ success: true, data: { deleted: true } });
}
