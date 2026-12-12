import { Router } from "express";
import { validateBody, validateParams } from "../middleware/validate.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { loginSchema, registerUserSchema } from "../schemas/auth.js";
import { userIdParamsSchema } from "../schemas/common.js";
import {
  loginHandler,
  refreshHandler,
  logoutHandler,
  meHandler,
  registerUserHandler,
  deleteUserHandler,
} from "../controllers/authController.js";
import { asyncHandler } from "../lib/asyncHandler.js";

export const authRouter = Router();

authRouter.post("/auth/login", validateBody(loginSchema), asyncHandler(loginHandler));
authRouter.post("/auth/refresh", asyncHandler(refreshHandler));
authRouter.post("/auth/logout", requireAuth, asyncHandler(logoutHandler));
authRouter.get("/me", requireAuth, asyncHandler(meHandler));
authRouter.post(
  "/users",
  requireAuth,
  requireRole("manager", "distributor"),
  validateBody(registerUserSchema),
  asyncHandler(registerUserHandler),
);
authRouter.delete(
  "/users/:id",
  requireAuth,
  requireRole("manager", "distributor"),
  validateParams(userIdParamsSchema),
  asyncHandler(deleteUserHandler),
);
