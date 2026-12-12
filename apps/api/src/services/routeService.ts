import { AppError } from '../lib/errors.js';
import { Route, Shop, AuditLog } from '../models/index.js';
import type { AuthUser } from '../middleware/auth.js';
import type { z } from 'zod';
import type { createRouteSchema } from '../schemas/route.js';

type CreateRouteInput = z.infer<typeof createRouteSchema>;

function dayRange(dateIso: string) {
  const d = new Date(dateIso);
  if (Number.isNaN(d.getTime())) {
    const now = new Date();
    const start = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0),
    );
    const end = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 23, 59, 59, 999),
    );
    return { start, end };
  }
  // Interpret YYYY-MM-DD as that calendar day (UTC). For full ISO timestamps, use UTC day.
  const start = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, 0, 0, 0));
  const end = new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 23, 59, 59, 999),
  );
  return { start, end };
}

export async function createRoute(input: CreateRouteInput, actor: AuthUser) {
  if (actor.role === 'agent') throw new AppError('Forbidden', 403, 'FORBIDDEN');
  const distributorId =
    actor.role === 'manager' ? actor.distributorId : (input.distributorId ?? actor.distributorId);
  if (!distributorId) throw new AppError('distributorId is required', 400, 'VALIDATION_ERROR');
  if (
    actor.role === 'manager' &&
    input.distributorId &&
    input.distributorId !== actor.distributorId
  ) {
    throw new AppError('Forbidden', 403, 'FORBIDDEN');
  }

  // @ts-ignore
  const stops = (input.stops ?? []).map((s, i) => ({ ...s, order: s.order ?? i + 1 }));
  const shopIds = stops.map((s) => s.shopId);
  if (shopIds.length > 0) {
    const count = await Shop.countDocuments({ _id: { $in: shopIds }, distributorId });
    if (count !== shopIds.length)
      throw new AppError(
        'One or more shops are invalid for this distributor',
        400,
        'INVALID_STOPS',
      );
  }

  const date = /^\d{4}-\d{2}-\d{2}$/.test(input.date)
    ? new Date(`${input.date}T00:00:00.000Z`)
    : new Date(input.date);
  const { start, end } = dayRange(input.date);
  const existing = await Route.findOne({
    agentId: input.agentId,
    distributorId,
    date: { $gte: start, $lte: end },
  });
  if (existing) {
    throw new AppError('Route already exists for this agent on this date.', 400, 'ROUTE_EXISTS');
  }

  const route = await Route.create({
    agentId: input.agentId,
    distributorId,
    date,
    stops: stops.map((s) => ({ shopId: s.shopId, order: s.order, status: 'pending' })),
    status: 'planned',
  });

  await AuditLog.create({
    actorId: actor.id,
    actorRole: actor.role,
    action: 'route_created',
    entityType: 'Route',
    entityId: String(route._id),
    distributorId,
    meta: { agentId: input.agentId, stopCount: (input.stops ?? []).length },
  });
  return route;
}

export async function getMyRouteForDate(actor: AuthUser, dateIso?: string) {
  if (actor.role !== 'agent') throw new AppError('Forbidden', 403, 'FORBIDDEN');
  const baseIso = dateIso ?? new Date().toISOString();
  const { start, end } = dayRange(baseIso);
  let route = await Route.findOne({ agentId: actor.id, date: { $gte: start, $lte: end } })
    .populate('stops.shopId', 'name address location contactPerson phone')
    .lean();
  // Timezone-tolerant fallback: if client/local-midnight conversion misses, return nearest today's route window.
  if (!route) {
    const now = new Date();
    const start2 = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0),
    );
    const end2 = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 23, 59, 59, 999),
    );
    route = await Route.findOne({ agentId: actor.id, date: { $gte: start2, $lte: end2 } })
      .populate('stops.shopId', 'name address location contactPerson phone')
      .lean();
  }
  return route;
}

export async function listRoutesForManager(actor: AuthUser, dateIso?: string) {
  if (actor.role === 'agent') throw new AppError('Forbidden', 403, 'FORBIDDEN');
  const filter: Record<string, unknown> = {};
  if (actor.distributorId) filter.distributorId = actor.distributorId;
  if (dateIso) {
    const { start, end } = dayRange(dateIso);
    filter.date = { $gte: start, $lte: end };
  }
  return Route.find(filter)
    .populate('agentId', 'name email phone role')
    .populate('stops.shopId', 'name address location contactPerson phone')
    .sort({ date: -1 })
    .limit(200)
    .lean();
}
export async function deleteRoute(routeId: string, actor: AuthUser) {
  if (actor.role === 'agent') throw new AppError('Forbidden', 403, 'FORBIDDEN');
  const filter: Record<string, unknown> = { _id: routeId };
  if (actor.role === 'manager') filter.distributorId = actor.distributorId;
  const route = await Route.findOneAndDelete(filter);
  if (!route) throw new AppError('Route not found', 404, 'NOT_FOUND');
  await AuditLog.create({
    actorId: actor.id,
    actorRole: actor.role,
    action: 'route_deleted',
    entityType: 'Route',
    entityId: routeId,
    distributorId: String(route.distributorId),
    meta: { agentId: String(route.agentId) },
  });
}
