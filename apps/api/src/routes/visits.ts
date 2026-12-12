import { Router } from "express";
import { asyncHandler } from "../lib/asyncHandler.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validateBody, validateParams } from "../middleware/validate.js";
import { checkInSchema, visitReportSchema, visitIdParamsSchema } from "../schemas/visit.js";
import { checkInHandler, visitReportHandler, visitReportPdfHandler } from "../controllers/visitController.js";
import { listVisitsHandler } from "../controllers/visitListController.js";

export const visitsRouter = Router();

visitsRouter.post("/visits/checkin", requireAuth, requireRole("agent"), validateBody(checkInSchema), asyncHandler(checkInHandler));
visitsRouter.get("/visits", requireAuth, requireRole("manager", "distributor", "agent"), asyncHandler(listVisitsHandler));
visitsRouter.post("/visits/:id/report", requireAuth, requireRole("agent"), validateParams(visitIdParamsSchema), validateBody(visitReportSchema), asyncHandler(visitReportHandler));
// Token query supported in handler for browser-tab opening from dashboard.
visitsRouter.get("/visits/:id/pdf", requireAuth, requireRole("manager", "distributor", "agent"), validateParams(visitIdParamsSchema), asyncHandler(visitReportPdfHandler));
