import { AppError } from '../lib/errors.js';
import { Attendance, Leave, Order, Route, Visit, VisitReport } from '../models/index.js';
import type { AuthUser } from '../middleware/auth.js';
import type { AgentDashboardPeriod } from '../schemas/agentDashboard.js';

const DAY_MS = 24 * 60 * 60 * 1000;

type SeriesPoint = {
  key: string;
  label: string;
  visits: number;
  orders: number;
  revenue: number;
  hours: number;
};

function addDays(date: Date, days: number) {
  return new Date(date.getTime() + days * DAY_MS);
}

function startOfDayUtc(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function startOfMonthUtc(date: Date, offset = 0) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + offset, 1));
}

function dateKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

function monthKey(date: Date) {
  return date.toISOString().slice(0, 7);
}

function bucketKey(period: AgentDashboardPeriod, date: Date) {
  return period === 'year' ? monthKey(date) : dateKey(date);
}

function rangeForPeriod(period: AgentDashboardPeriod) {
  const today = startOfDayUtc(new Date());
  if (period === 'week') {
    const start = addDays(today, -6);
    const end = addDays(today, 1);
    return { start, end, previousStart: addDays(start, -7), previousEnd: start };
  }
  if (period === 'month') {
    const start = addDays(today, -29);
    const end = addDays(today, 1);
    return { start, end, previousStart: addDays(start, -30), previousEnd: start };
  }
  const start = startOfMonthUtc(today, -11);
  const end = startOfMonthUtc(today, 1);
  return { start, end, previousStart: startOfMonthUtc(today, -23), previousEnd: start };
}

function bucketsForPeriod(period: AgentDashboardPeriod, start: Date, end: Date): SeriesPoint[] {
  const points: SeriesPoint[] = [];
  if (period === 'year') {
    for (let cursor = start; cursor < end; cursor = startOfMonthUtc(cursor, 1)) {
      points.push({
        key: monthKey(cursor),
        label: cursor.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }),
        visits: 0,
        orders: 0,
        revenue: 0,
        hours: 0,
      });
    }
    return points;
  }
  for (let cursor = start; cursor < end; cursor = addDays(cursor, 1)) {
    points.push({
      key: dateKey(cursor),
      label:
        period === 'week'
          ? cursor.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' })
          : cursor.toLocaleDateString('en-US', { day: '2-digit', month: 'short', timeZone: 'UTC' }),
      visits: 0,
      orders: 0,
      revenue: 0,
      hours: 0,
    });
  }
  return points;
}

function refName(value: unknown, fallback: string) {
  if (value && typeof value === 'object' && 'name' in value) {
    const name = (value as { name?: unknown }).name;
    return typeof name === 'string' && name ? name : fallback;
  }
  return fallback;
}

function percentChange(current: number, previous: number) {
  if (!previous) return null;
  return Math.round(((current - previous) / previous) * 100);
}

function overlapDays(start: Date, end: Date, rangeStart: Date, rangeEnd: Date) {
  const endExclusive = new Date(end.getTime() + DAY_MS);
  const from = Math.max(start.getTime(), rangeStart.getTime());
  const to = Math.min(endExclusive.getTime(), rangeEnd.getTime());
  return to <= from ? 0 : Math.ceil((to - from) / DAY_MS);
}

export async function getAgentDashboard(period: AgentDashboardPeriod, actor: AuthUser) {
  if (actor.role !== 'agent') throw new AppError('Forbidden', 403, 'FORBIDDEN');
  if (!actor.distributorId) throw new AppError('Forbidden', 403, 'FORBIDDEN');

  const { start, end, previousStart, previousEnd } = rangeForPeriod(period);
  const scope = { agentId: actor.id, distributorId: actor.distributorId };

  const [
    visits,
    orders,
    reports,
    routes,
    attendance,
    leaves,
    previousVisits,
    previousOrders,
    previousReports,
  ] = await Promise.all([
    Visit.find({ ...scope, checkInAt: { $gte: start, $lt: end } })
      .sort({ checkInAt: -1 })
      .populate('shopId', 'name')
      .select('shopId checkInAt checkOutAt report')
      .lean(),
    Order.find({ ...scope, placedAt: { $gte: start, $lt: end } })
      .select('status totalAmount placedAt')
      .lean(),
    VisitReport.find({ ...scope, submittedAt: { $gte: start, $lt: end } })
      .select('submittedAt')
      .lean(),
    Route.find({ ...scope, date: { $gte: start, $lt: end } })
      .select('stops')
      .lean(),
    Attendance.find({ ...scope, timeIn: { $gte: start, $lt: end } })
      .select('date timeIn timeOut')
      .lean(),
    Leave.find({ ...scope, status: 'Approved', startDate: { $lt: end }, endDate: { $gte: start } })
      .select('startDate endDate type')
      .lean(),
    Visit.countDocuments({ ...scope, checkInAt: { $gte: previousStart, $lt: previousEnd } }),
    Order.countDocuments({ ...scope, placedAt: { $gte: previousStart, $lt: previousEnd } }),
    VisitReport.countDocuments({
      ...scope,
      submittedAt: { $gte: previousStart, $lt: previousEnd },
    }),
  ]);

  const series = bucketsForPeriod(period, start, end);
  const seriesByKey = new Map(series.map((point) => [point.key, point]));

  for (const visit of visits) {
    const point = seriesByKey.get(bucketKey(period, visit.checkInAt));
    if (point) point.visits += 1;
  }

  let revenue = 0;
  for (const order of orders) {
    revenue += Number(order.totalAmount) || 0;
    const point = seriesByKey.get(bucketKey(period, order.placedAt));
    if (point) {
      point.orders += 1;
      point.revenue += Number(order.totalAmount) || 0;
    }
  }

  let minutesWorked = 0;
  const attendedDates = new Set<string>();
  for (const record of attendance) {
    attendedDates.add(record.date);
    if (!record.timeOut) continue;
    const minutes = (record.timeOut.getTime() - record.timeIn.getTime()) / 60000;
    if (minutes <= 0) continue;
    minutesWorked += minutes;
    const point = seriesByKey.get(bucketKey(period, record.timeIn));
    if (point) point.hours += minutes / 60;
  }

  let leaveDays = 0;
  for (const leave of leaves) {
    leaveDays += overlapDays(leave.startDate, leave.endDate, start, end);
  }

  for (const point of series) {
    point.revenue = Math.round(point.revenue);
    point.hours = Math.round(point.hours * 10) / 10;
  }

  const plannedVisits = routes.reduce((total, route) => total + route.stops.length, 0);
  const completedVisits = visits.filter((visit) => visit.checkOutAt).length;
  const openVisits = visits.length - completedVisits;
  const ordersCancelled = orders.filter((order) => order.status === 'cancelled').length;
  const ordersConfirmed = orders.filter((order) => order.status === 'confirmed').length;
  const ordersPlaced = orders.length - ordersCancelled - ordersConfirmed;

  return {
    period,
    range: { start, end },
    summary: {
      visits: visits.length,
      plannedVisits,
      completedVisits,
      openVisits,
      orders: orders.length,
      revenue: Math.round(revenue),
      reports: reports.length,
      attendanceDays: attendedDates.size,
      hoursWorked: Math.round((minutesWorked / 60) * 10) / 10,
      leaveDays,
      completionRate: plannedVisits > 0 ? Math.round((completedVisits / plannedVisits) * 100) : 0,
    },
    comparison: {
      visits: percentChange(visits.length, previousVisits),
      orders: percentChange(orders.length, previousOrders),
      reports: percentChange(reports.length, previousReports),
    },
    breakdown: {
      visits: { completed: completedVisits, open: openVisits },
      orders: { placed: ordersPlaced, confirmed: ordersConfirmed, cancelled: ordersCancelled },
    },
    series,
    recentActivity: visits.slice(0, 5).map((visit) => ({
      id: String(visit._id),
      shopName: refName(visit.shopId, 'Shop'),
      checkInAt: visit.checkInAt,
      checkOutAt: visit.checkOutAt ?? null,
    })),
  };
}
