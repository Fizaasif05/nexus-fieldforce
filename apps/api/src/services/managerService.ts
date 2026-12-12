import mongoose from "mongoose";
import { AppError } from "../lib/errors.js";
import { Visit, User, Route, Order, VisitReport, AuditLog } from "../models/index.js";
import type { AuthUser } from "../middleware/auth.js";

type LiveAgentRow = {
  _id: unknown;
  lastVisitId: unknown;
  lastCheckInAt: Date;
  lastLocation: { type: "Point"; coordinates: [number, number] };
  lastShopId: unknown;
};

export async function getLiveAgents(actor: AuthUser) {
  if (actor.role === "agent") throw new AppError("Forbidden", 403, "FORBIDDEN");
  const since = new Date(Date.now() - 8 * 60 * 60 * 1000); // last 8 hours
  const match: Record<string, unknown> = { checkInAt: { $gte: since } };
  if (actor.distributorId) match.distributorId = new mongoose.Types.ObjectId(actor.distributorId);

  const latest = (await Visit.aggregate([
    { $match: match },
    { $sort: { checkInAt: -1 } },
    {
      $group: {
        _id: "$agentId",
        lastVisitId: { $first: "$_id" },
        lastCheckInAt: { $first: "$checkInAt" },
        lastLocation: { $first: "$checkInLocation" },
        lastShopId: { $first: "$shopId" },
      },
    },
    { $limit: 200 },
  ])) as LiveAgentRow[];

  const agentIds = latest.map((r) => r._id);
  const agents = await User.find({ _id: { $in: agentIds } }).select("name phone role isActive").lean();
  const byId = new Map(agents.map((a) => [String((a as { _id: unknown })._id), a as { name?: string; phone?: string }]));

  return latest.map((r) => {
    const a = byId.get(String(r._id));
    return {
      agentId: String(r._id),
      name: a?.name ?? "Unknown",
      phone: a?.phone ?? null,
      lastCheckInAt: r.lastCheckInAt,
      lastLocation: r.lastLocation,
      lastShopId: String(r.lastShopId),
      lastVisitId: String(r.lastVisitId),
    };
  });
}

export async function listAgents(actor: AuthUser) {
  if (actor.role === "agent") throw new AppError("Forbidden", 403, "FORBIDDEN");
  const filter: Record<string, unknown> = { role: "agent" };
  if (actor.distributorId) filter.distributorId = actor.distributorId;
  const agents = await User.find(filter).select("name email phone role distributorId isActive").sort({ name: 1 }).lean();
  return agents.map((a: any) => ({
    id: String(a._id),
    name: String(a.name ?? ""),
    email: String(a.email ?? ""),
    phone: String(a.phone ?? ""),
    role: String(a.role ?? "agent"),
    isActive: Boolean(a.isActive),
  }));
}

function dayRangeUtc(date = new Date()) {
  const start = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 0, 0, 0, 0));
  const end = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 23, 59, 59, 999));
  return { start, end };
}

export async function getManagerDashboard(actor: AuthUser) {
  if (actor.role === "agent") throw new AppError("Forbidden", 403, "FORBIDDEN");
  const distFilter: Record<string, unknown> = {};
  if (actor.distributorId) distFilter.distributorId = actor.distributorId;
  const { start, end } = dayRangeUtc(new Date());

  const [agents, routesToday, ordersToday, visitsToday, reportsToday, recentVisits, geofenceRejects] = await Promise.all([
    User.find({ role: "agent", ...distFilter }).select("_id isActive").lean(),
    Route.find({ ...distFilter, date: { $gte: start, $lte: end } }).select("stops status agentId").lean(),
    Order.find({ ...distFilter, placedAt: { $gte: start, $lte: end } }).select("totalAmount status placedAt").lean(),
    Visit.find({ ...distFilter, checkInAt: { $gte: start, $lte: end } }).select("_id").lean(),
    VisitReport.find({ ...distFilter, submittedAt: { $gte: start, $lte: end } }).select("_id").lean(),
    Visit.find({ ...distFilter })
      .sort({ checkInAt: -1 })
      .limit(10)
      .populate("agentId", "name")
      .populate("shopId", "name")
      .select("agentId shopId checkInAt checkOutAt")
      .lean(),
    AuditLog.countDocuments({ ...distFilter, action: "visit_geofence_rejected", createdAt: { $gte: start, $lte: end } }),
  ]);

  const plannedStops = routesToday.reduce((n, r: any) => n + ((r.stops || []).length), 0);
  const visitedStops = routesToday.reduce((n, r: any) => n + ((r.stops || []).filter((s: any) => s.status === "visited").length), 0);
  const pendingVisits = Math.max(0, plannedStops - visitedStops);
  const totalRevenue = ordersToday.reduce((s, o: any) => s + (Number(o.totalAmount) || 0), 0);

  return {
    totalActiveAgents: agents.filter((a: any) => a.isActive).length,
    totalAgents: agents.length,
    visitsDone: visitedStops,
    visitsPlanned: plannedStops,
    ordersToday: ordersToday.length,
    totalRevenue,
    pendingVisits,
    reportsSubmitted: reportsToday.length,
    geofenceRejects,
    recentActivity: recentVisits.map((v: any) => ({
      id: String(v._id),
      agentName: typeof v.agentId === "object" ? (v.agentId?.name || "Agent") : "Agent",
      shopName: typeof v.shopId === "object" ? (v.shopId?.name || "Shop") : "Shop",
      checkInAt: v.checkInAt,
      checkOutAt: v.checkOutAt ?? null,
    })),
  };
}
