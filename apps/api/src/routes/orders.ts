import { Router } from "express";
import { asyncHandler } from "../lib/asyncHandler.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { createOrderSchema } from "../schemas/order.js";
import { createOrderHandler, myOrdersHandler, listOrdersHandler } from "../controllers/orderController.js";

export const ordersRouter = Router();

ordersRouter.post("/orders", requireAuth, requireRole("agent"), validateBody(createOrderSchema), asyncHandler(createOrderHandler));
ordersRouter.get("/orders/my", requireAuth, requireRole("agent"), asyncHandler(myOrdersHandler));
ordersRouter.get("/orders", requireAuth, asyncHandler(listOrdersHandler));
