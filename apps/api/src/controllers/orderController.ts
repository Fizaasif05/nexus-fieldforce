import type { Response } from "express";
import type { AuthedRequest } from "../middleware/auth.js";
import { AppError } from "../lib/errors.js";
import { createOrder, listMyOrders, listOrdersForManager } from "../services/orderService.js";

export async function createOrderHandler(req: AuthedRequest, res: Response) {
  if (!req.user) throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
  const order = await createOrder(req.body, req.user);
  res.status(201).json({ success: true, data: { order } });
}

export async function myOrdersHandler(req: AuthedRequest, res: Response) {
  if (!req.user) throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
  const orders = await listMyOrders(req.user);
  res.status(200).json({ success: true, data: { orders } });
}

export async function listOrdersHandler(req: AuthedRequest, res: Response) {
  if (!req.user) throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
  const orders = req.user.role === "agent" ? await listMyOrders(req.user) : await listOrdersForManager(req.user);
  res.status(200).json({ success: true, data: { orders } });
}
