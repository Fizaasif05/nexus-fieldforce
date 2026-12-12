import type { Response } from "express";
import type { AuthedRequest } from "../middleware/auth.js";
import { AppError } from "../lib/errors.js";
import { getLiveAgents, listAgents, getManagerDashboard } from "../services/managerService.js";

export async function liveAgentsHandler(req: AuthedRequest, res: Response) {
  if (!req.user) throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
  const agents = await getLiveAgents(req.user);
  res.status(200).json({ success: true, data: { agents } });
}

export async function listAgentsHandler(req: AuthedRequest, res: Response) {
  if (!req.user) throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
  const agents = await listAgents(req.user);
  res.status(200).json({ success: true, data: { agents } });
}

export async function managerDashboardHandler(req: AuthedRequest, res: Response) {
  if (!req.user) throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
  const dashboard = await getManagerDashboard(req.user);
  res.status(200).json({ success: true, data: { dashboard } });
}
