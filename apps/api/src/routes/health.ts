import mongoose from "mongoose";
import { Router } from "express";

export const healthRouter = Router();

healthRouter.get("/health", (_req, res) => {
  const dbState = mongoose.connection.readyState; // 1 connected
  const db = dbState === 1 ? "connected" : dbState === 2 ? "connecting" : "disconnected";
  res.status(200).json({
    success: true,
    data: {
      status: "ok",
      service: "nexus-fieldforce-api",
      db,
      time: new Date().toISOString(),
    },
  });
});
