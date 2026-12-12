import type { Response } from "express";
import type { AuthedRequest } from "../middleware/auth.js";
import { AppError } from "../lib/errors.js";
import { createShop, listShops, nearbyShops } from "../services/shopService.js";

export async function createShopHandler(req: AuthedRequest, res: Response) {
  if (!req.user) throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
  const shop = await createShop(req.body, req.user);
  res.status(201).json({ success: true, data: { shop } });
}

export async function listShopsHandler(req: AuthedRequest, res: Response) {
  if (!req.user) throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
  const shops = await listShops(req.user);
  res.status(200).json({ success: true, data: { shops } });
}

export async function nearbyShopsHandler(req: AuthedRequest, res: Response) {
  if (!req.user) throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
  const q = req.query as unknown as { lng: number; lat: number; radiusMeters: number };
  const shops = await nearbyShops(q, req.user);
  res.status(200).json({ success: true, data: { shops } });
}
