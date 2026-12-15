import { Router } from "express";
import { asyncHandler } from "../lib/asyncHandler.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import type { AuthUser } from "../middleware/auth.js";
import { Attendance, Leave, Order, Route, Visit, VisitReport } from "../models/index.js";

const PERIOD_DURATIONS = {
  week: 7 * 24 * 60 * 60 * 1000,
  month: 30 * 24 * 60 * 60 * 1000,
  year: 365 * 24 * 60 * 60 * 1000,
};

function periodStartEnd(period: string, now = new Date()) {
  const ms = PERIOD_DURATIONS[period as keyof typeof PERIOD_DURATIONS] || PERIOD_DURATIONS.week;
  const end = new Date(now.getTime() + 5 * 60 * 60 * 1000);
  const start = new Date(end.getTime() - ms);
  return { start, end };
}

function previousPeriod(start: Date, end: Date) {
  const duration = end.getTime() - start.getTime();
  const prevEnd = new Date(start.getTime());
  const prevStart = new Date(prevEnd.getTime() - duration);
  return { start: prevStart, end: prevEnd };
}

function toKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

export const analyticsRouter = Router();

analyticsRouter.get(
  "/agent/analytics",
  requireAuth,
  requireRole("agent"),
  asyncHandler(async (req: any, res) => {
    const agentId = req.user.id;
    const period = (req.query.period as string) || "week";
    const { start, end } = periodStartEnd(period);
    const { start: prevStart, end: prevEnd } = previousPeriod(start, end);

    const visits = await Visit.find({ agentId, checkInAt: { $gte: start, $lt: end } }).select("shopId checkOutAt").lean();
    const visitsPrev = await Visit.find({ agentId, checkInAt: { $gte: prevStart, $lt: prevEnd } }).select("shopId checkOutAt").lean();

    const orders = await Order.find({ agentId, placedAt: { $gte: start, $lt: end } }).select("totalAmount status").lean();
    const ordersPrev = await Order.find({ agentId, placedAt: { $gte: prevStart, $lt: prevEnd } }).select("totalAmount status").lean();

    const reports = await VisitReport.find({ agentId, submittedAt: { $gte: start, $lt: end } }).lean();
    const reportsPrev = await VisitReport.find({ agentId, submittedAt: { $gte: prevStart, $lt: prevEnd } }).lean();

    const routes = await Route.find({ agentId, date: { $gte: start, $lt: end } }).lean();
    const routesPrev = await Route.find({ agentId, date: { $gte: prevStart, $lt: prevEnd } }).lean();

    const leaves = await Leave.find({ agentId, status: "Approved", startDate: { $lt: end }, endDate: { $gte: start } }).lean();

    // unique shop count
    const uniqueShops = Array.from(new Set(visits.map((v) => v.shopId?.toString()))).length;
    const uniqueShopsPrev = Array.from(new Set(visitsPrev.map((v) => v.shopId?.toString()))).length;

    // sales
    const totalSales = orders.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);
    const totalSalesPrev = ordersPrev.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);

    // order status breakdown
    const orderStatus = { placed: 0, confirmed: 0, dispatched: 0, cancelled: 0 };
    orders.forEach((o) => {
      const s = o.status || "placed";
      if (s in orderStatus) orderStatus[s as keyof typeof orderStatus] = (orderStatus[s as keyof typeof orderStatus] || 0) + 1;
    });
    const orderStatusPrev = { placed: 0, confirmed: 0, dispatched: 0, cancelled: 0 };
    ordersPrev.forEach((o) => {
      const s = o.status || "placed";
      if (s in orderStatusPrev) orderStatusPrev[s as keyof typeof orderStatusPrev] = (orderStatusPrev[s as keyof typeof orderStatusPrev] || 0) + 1;
    });

    // visit status breakdown
    const visitStatus = { pending: 0, visited: 0, skipped: 0 };
    visits.forEach((v) => {
      if (!v.checkOutAt) visitStatus.pending = (visitStatus.pending || 0) + 1;
      else if (v.checkOutAt) visitStatus.visited = (visitStatus.visited || 0) + 1;
      else visitStatus.skipped = (visitStatus.skipped || 0) + 1;
    });
    const visitStatusPrev = { pending: 0, visited: 0, skipped: 0 };
    visitsPrev.forEach((v) => {
      if (!v.checkOutAt) visitStatusPrev.pending = (visitStatusPrev.pending || 0) + 1;
      else if (v.checkOutAt) visitStatusPrev.visited = (visitStatusPrev.visited || 0) + 1;
      else visitStatusPrev.skipped = (visitStatusPrev.skipped || 0) + 1;
    });

    return res.status(200).json({
      success: true,
      data: {
        period,
        summary: {
          totalVisits: visits.length,
          totalCheckIns: visits.filter((v) => v.checkOutAt).length,
          totalOrders: orders.length,
          totalSales: Math.round(totalSales),
          totalVisitReports: reports.length,
          uniqueRoutesCount: Array.from(new Set(routes.map((r) => r._id?.toString()))).length,
          uniqueShopsCount: uniqueShops,
          leavesCount: leaves.length,
        },
        comparison: {
          totalVisits: visitsPrev.length,
          totalOrders: ordersPrev.length,
          totalSales: Math.round(totalSalesPrev),
          totalVisitReports: reportsPrev.length,
        },
        salesTrend: [],
        visitsAndOrders: [],
        orderStatusBreakdown: orderStatus,
        visitStatusBreakdown: visitStatus,
      },
    });
  })
);
