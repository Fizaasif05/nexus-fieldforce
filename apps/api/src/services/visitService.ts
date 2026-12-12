import mongoose from "mongoose";
import { AppError } from "../lib/errors.js";
import { Visit, Shop, Route, AuditLog } from "../models/index.js";
import type { AuthUser } from "../middleware/auth.js";
import type { z } from "zod";
import type { checkInSchema, visitReportSchema } from "../schemas/visit.js";
import { emitToDistributor } from "../lib/socket.js";
import { env } from "../config/env.js";

type CheckInInput = z.infer<typeof checkInSchema>;
type VisitReportInput = z.infer<typeof visitReportSchema>;

const GEOFENCE_METERS = 100;

export async function checkIn(input: CheckInInput, actor: AuthUser) {
  if (actor.role !== "agent") throw new AppError("Forbidden", 403, "FORBIDDEN");
  if (input.isMockLocation) {
    await AuditLog.create({
      actorId: actor.id,
      actorRole: actor.role,
      action: "checkin_rejected_mock_location",
      entityType: "Shop",
      entityId: input.shopId,
      distributorId: actor.distributorId ?? null,
      meta: { reason: "mock_location" },
    });
    throw new AppError("Mock location is not allowed", 400, "MOCK_LOCATION_REJECTED");
  }

  const shop = await Shop.findById(input.shopId);
  if (!shop || !shop.isActive) throw new AppError("Shop not found", 404, "NOT_FOUND");
  if (actor.distributorId && String(shop.distributorId) !== String(actor.distributorId)) {
    throw new AppError("Forbidden", 403, "FORBIDDEN");
  }

  const [lng, lat] = input.location.coordinates;
  if (!env.BYPASS_GEOFENCE) {
    const nearby = await Shop.findOne({
      _id: shop._id,
      location: {
        $near: {
          $geometry: { type: "Point", coordinates: [lng, lat] },
          $maxDistance: GEOFENCE_METERS,
        },
      },
    }).select("_id");
    if (!nearby) {
      await AuditLog.create({
        actorId: actor.id,
        actorRole: actor.role,
        action: "checkin_rejected_geofence",
        entityType: "Shop",
        entityId: String(shop._id),
        distributorId: shop.distributorId,
        meta: { lng, lat, radiusMeters: GEOFENCE_METERS },
      });
      throw new AppError("Outside allowed check-in radius", 400, "OUTSIDE_GEOFENCE");
    }
  }

  let routeId: mongoose.Types.ObjectId | null = null;
  if (input.routeId) {
    const route = await Route.findOne({ _id: input.routeId, agentId: actor.id });
    if (!route) throw new AppError("Route not found", 404, "NOT_FOUND");
    routeId = route._id as mongoose.Types.ObjectId;
  }

  const visit = await Visit.create({
    agentId: actor.id,
    shopId: shop._id,
    routeId,
    distributorId: shop.distributorId,
    checkInAt: new Date(),
    checkInLocation: { type: "Point", coordinates: [lng, lat] },
    gpsAccuracyMeters: input.gpsAccuracyMeters,
    isMockLocation: false,
    deviceInfo: input.deviceInfo,
  });

  if (routeId) {
    await Route.updateOne(
      { _id: routeId, "stops.shopId": shop._id },
      { $set: { "stops.$.status": "visited", status: "in_progress" } },
    );
  }

  await AuditLog.create({
    actorId: actor.id,
    actorRole: actor.role,
    action: "visit_checkin",
    entityType: "Visit",
    entityId: String(visit._id),
    distributorId: shop.distributorId,
    meta: { shopId: String(shop._id), routeId: routeId ? String(routeId) : null },
  });

  emitToDistributor(String(shop.distributorId), "agent:checkin", {
    visitId: String(visit._id),
    agentId: actor.id,
    shopId: String(shop._id),
    distributorId: String(shop.distributorId),
    location: { type: "Point", coordinates: [lng, lat] },
    checkInAt: visit.checkInAt,
  });

  return visit;
}

export async function submitVisitReport(visitId: string, input: VisitReportInput, actor: AuthUser) {
  if (actor.role !== "agent") throw new AppError("Forbidden", 403, "FORBIDDEN");
  const visit = await Visit.findOne({ _id: visitId, agentId: actor.id });
  if (!visit) throw new AppError("Visit not found", 404, "NOT_FOUND");
  visit.report = input.report;
  visit.checkOutAt = input.checkOutAt ? new Date(input.checkOutAt) : new Date();
  await visit.save();

  await AuditLog.create({
    actorId: actor.id,
    actorRole: actor.role,
    action: "visit_report_submitted",
    entityType: "Visit",
    entityId: String(visit._id),
    distributorId: visit.distributorId,
  });

  return visit;
}
