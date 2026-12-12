import { AppError } from "../lib/errors.js";
import { Shop, AuditLog } from "../models/index.js";
import type { AuthUser } from "../middleware/auth.js";
import type { z } from "zod";
import type { createShopSchema, nearbyShopsQuerySchema } from "../schemas/shop.js";

type CreateShopInput = z.infer<typeof createShopSchema>;
type NearbyQuery = z.infer<typeof nearbyShopsQuerySchema>;

export async function createShop(input: CreateShopInput, actor: AuthUser) {
  const distributorId = actor.role === "manager" ? actor.distributorId : (input.distributorId ?? actor.distributorId);
  if (!distributorId) throw new AppError("distributorId is required", 400, "VALIDATION_ERROR");
  if (actor.role === "manager" && input.distributorId && input.distributorId !== actor.distributorId) {
    throw new AppError("Forbidden", 403, "FORBIDDEN");
  }
  const shop = await Shop.create({
    name: input.name,
    address: input.address,
    location: input.location,
    distributorId,
    contactPerson: input.contactPerson,
    phone: input.phone,
    isActive: true,
  });
  await AuditLog.create({
    actorId: actor.id,
    actorRole: actor.role,
    action: "shop_created",
    entityType: "Shop",
    entityId: String(shop._id),
    distributorId,
  });
  return shop;
}

export async function listShops(actor: AuthUser) {
  const filter: Record<string, unknown> = {};
  if (actor.distributorId) filter.distributorId = actor.distributorId;
  if (actor.role === "agent") filter.isActive = true;
  return Shop.find(filter).sort({ name: 1 }).lean();
}

export async function nearbyShops(query: NearbyQuery, actor: AuthUser) {
  const filter: Record<string, unknown> = {
    location: {
      $near: {
        $geometry: { type: "Point", coordinates: [query.lng, query.lat] },
        $maxDistance: query.radiusMeters,
      },
    },
  };
  if (actor.distributorId) filter.distributorId = actor.distributorId;
  if (actor.role === "agent") filter.isActive = true;
  return Shop.find(filter).limit(50).lean();
}
