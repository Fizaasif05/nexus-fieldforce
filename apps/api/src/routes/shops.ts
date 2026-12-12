import { Router } from "express";
import { asyncHandler } from "../lib/asyncHandler.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validateBody, validateQuery } from "../middleware/validate.js";
import { createShopSchema, nearbyShopsQuerySchema } from "../schemas/shop.js";
import { createShopHandler, listShopsHandler, nearbyShopsHandler } from "../controllers/shopController.js";

export const shopsRouter = Router();

shopsRouter.post("/shops", requireAuth, requireRole("manager", "distributor"), validateBody(createShopSchema), asyncHandler(createShopHandler));
shopsRouter.get("/shops", requireAuth, asyncHandler(listShopsHandler));
shopsRouter.get("/shops/nearby", requireAuth, validateQuery(nearbyShopsQuerySchema), asyncHandler(nearbyShopsHandler));
