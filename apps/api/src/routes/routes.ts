import { Router } from "express";
import { asyncHandler } from "../lib/asyncHandler.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validateBody, validateQuery, validateParams } from "../middleware/validate.js";
import { createRouteSchema, routeDateQuerySchema, routeIdParamsSchema } from "../schemas/route.js";
import { createRouteHandler, myTodayRouteHandler, listRoutesHandler, deleteRouteHandler } from "../controllers/routeController.js";

export const routesRouter = Router();

routesRouter.post("/routes", requireAuth, requireRole("manager", "distributor"), validateBody(createRouteSchema), asyncHandler(createRouteHandler));
routesRouter.get("/routes/today", requireAuth, requireRole("agent"), validateQuery(routeDateQuerySchema), asyncHandler(myTodayRouteHandler));
routesRouter.get("/routes", requireAuth, requireRole("manager", "distributor"), validateQuery(routeDateQuerySchema), asyncHandler(listRoutesHandler));
routesRouter.delete("/routes/:id", requireAuth, requireRole("manager", "distributor"), validateParams(routeIdParamsSchema), asyncHandler(deleteRouteHandler));
