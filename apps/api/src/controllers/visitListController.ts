import type { Response } from "express";
import type { AuthedRequest } from "../middleware/auth.js";
import { AppError } from "../lib/errors.js";
import { Visit } from "../models/index.js";

export async function listVisitsHandler(req: AuthedRequest, res: Response) {
  if (!req.user) throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
  const { agentId, limit } = req.query as { agentId?: string; limit?: string };
  const filter: Record<string, unknown> = {};
  if (req.user.role === "agent") filter.agentId = req.user.id;
  else {
    if (req.user.distributorId) filter.distributorId = req.user.distributorId;
    if (agentId) filter.agentId = agentId;
  }
  const lim = Math.min(100, Math.max(1, Number(limit || 20) || 20));
  const visits = await Visit.find(filter)
    .sort({ checkInAt: -1 })
    .limit(lim)
    .populate("shopId", "name address")
    .populate("agentId", "name email")
    .lean();
  res.status(200).json({ success: true, data: { visits } });
}
