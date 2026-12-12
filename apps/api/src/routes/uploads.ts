import { Router } from "express";
import { asyncHandler } from "../lib/asyncHandler.js";
import { requireAuth } from "../middleware/auth.js";
import { selfieUpload } from "../lib/upload.js";
import { uploadSelfieHandler, serveSelfieHandler } from "../controllers/uploadController.js";

export const uploadsRouter = Router();

uploadsRouter.post("/uploads/selfie", requireAuth, selfieUpload.single("selfie"), asyncHandler(uploadSelfieHandler));
uploadsRouter.get("/uploads/selfies/:userId/:filename", requireAuth, asyncHandler(serveSelfieHandler));
