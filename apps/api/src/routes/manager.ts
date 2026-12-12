import { Router } from "express";
import { asyncHandler } from "../lib/asyncHandler.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { liveAgentsHandler, listAgentsHandler, managerDashboardHandler } from "../controllers/managerController.js";

export const managerRouter = Router();

managerRouter.get("/manager/live-agents", requireAuth, requireRole("manager", "distributor"), asyncHandler(liveAgentsHandler));
managerRouter.get("/manager/agents", requireAuth, requireRole("manager", "distributor"), asyncHandler(listAgentsHandler));
managerRouter.get("/manager/dashboard", requireAuth, requireRole("manager", "distributor"), asyncHandler(managerDashboardHandler));
