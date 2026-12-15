import { Types } from 'mongoose';
import { AppError } from '../lib/errors.js';
import { AuditLog, Leave } from '../models/index.js';
import type { AuthUser } from '../middleware/auth.js';
import type {
  CreateLeaveInput,
  ManagerLeaveQuery,
  MyLeaveQuery,
  ReviewLeaveInput,
} from '../schemas/leave.js';

function requireAgentScope(actor: AuthUser) {
  if (actor.role !== 'agent') throw new AppError('Forbidden', 403, 'FORBIDDEN');
  if (!actor.distributorId) throw new AppError('Forbidden', 403, 'FORBIDDEN');
  return actor.distributorId;
}

function requireManagerScope(actor: AuthUser) {
  if (actor.role !== 'manager' && actor.role !== 'distributor') {
    throw new AppError('Forbidden', 403, 'FORBIDDEN');
  }
  if (!actor.distributorId) throw new AppError('Forbidden', 403, 'FORBIDDEN');
  return actor.distributorId;
}

function startOfDay(dateKey: string) {
  return new Date(`${dateKey}T00:00:00.000Z`);
}

function startOfYear(year: number) {
  return new Date(Date.UTC(year, 0, 1));
}

function inclusiveDays(start: Date, end: Date) {
  const dayMs = 24 * 60 * 60 * 1000;
  return Math.floor((end.getTime() - start.getTime()) / dayMs) + 1;
}

export async function applyLeave(input: CreateLeaveInput, actor: AuthUser) {
  const distributorId = requireAgentScope(actor);
  const leave = await Leave.create({
    agentId: actor.id,
    distributorId,
    type: input.type,
    startDate: startOfDay(input.startDate),
    endDate: startOfDay(input.endDate),
    reason: input.reason,
    status: 'Pending',
    reviewedBy: null,
    reviewedAt: null,
  });

  await AuditLog.create({
    actorId: actor.id,
    actorRole: actor.role,
    action: 'leave_applied',
    entityType: 'Leave',
    entityId: String(leave._id),
    distributorId,
    meta: { type: input.type, startDate: input.startDate, endDate: input.endDate },
  });

  return leave;
}

export async function listMyLeaves(input: MyLeaveQuery, actor: AuthUser) {
  requireAgentScope(actor);
  const filter: Record<string, unknown> = { agentId: actor.id };
  if (input.status) filter.status = input.status;

  const year = input.year ?? new Date().getUTCFullYear();
  const yearStart = startOfYear(year);
  const yearEnd = startOfYear(year + 1);
  filter.startDate = { $gte: yearStart, $lt: yearEnd };

  const records = await Leave.find(filter)
    .sort({ startDate: -1 })
    .limit(input.limit)
    .populate('reviewedBy', 'name')
    .lean();

  const yearLeaves = await Leave.find({
    agentId: actor.id,
    startDate: { $gte: yearStart, $lt: yearEnd },
  }).lean();
  const summary = {
    year,
    total: yearLeaves.length,
    pending: yearLeaves.filter((item) => item.status === 'Pending').length,
    approved: yearLeaves.filter((item) => item.status === 'Approved').length,
    rejected: yearLeaves.filter((item) => item.status === 'Rejected').length,
    cancelled: yearLeaves.filter((item) => item.status === 'Cancelled').length,
    approvedDays: yearLeaves
      .filter((item) => item.status === 'Approved')
      .reduce((total, item) => total + inclusiveDays(item.startDate, item.endDate), 0),
  };

  return { records, summary };
}

export async function cancelMyLeave(leaveId: string, actor: AuthUser) {
  requireAgentScope(actor);
  const leave = await Leave.findOne({ _id: leaveId, agentId: actor.id });
  if (!leave) throw new AppError('Leave request not found', 404, 'NOT_FOUND');
  if (leave.status !== 'Pending')
    throw new AppError('Only pending leave requests can be cancelled', 400, 'INVALID_LEAVE_STATUS');

  leave.status = 'Cancelled';
  await leave.save();

  await AuditLog.create({
    actorId: actor.id,
    actorRole: actor.role,
    action: 'leave_cancelled',
    entityType: 'Leave',
    entityId: String(leave._id),
    distributorId: leave.distributorId,
    meta: { status: leave.status },
  });

  return leave;
}

export async function listLeavesForManager(input: ManagerLeaveQuery, actor: AuthUser) {
  const distributorId = requireManagerScope(actor);
  const filter: Record<string, unknown> = { distributorId };
  if (input.status) filter.status = input.status;

  return Leave.find(filter)
    .sort({ startDate: -1 })
    .limit(input.limit)
    .populate('agentId', 'name email phone')
    .populate('reviewedBy', 'name')
    .lean();
}

export async function reviewLeave(leaveId: string, input: ReviewLeaveInput, actor: AuthUser) {
  const distributorId = requireManagerScope(actor);
  const leave = await Leave.findOne({ _id: leaveId, distributorId });
  if (!leave) throw new AppError('Leave request not found', 404, 'NOT_FOUND');
  if (leave.status !== 'Pending')
    throw new AppError('Leave request already reviewed', 400, 'INVALID_LEAVE_STATUS');

  leave.status = input.status;
  leave.reviewedBy = new Types.ObjectId(actor.id);
  leave.reviewedAt = new Date();
  leave.reviewNote = input.note;
  await leave.save();

  await AuditLog.create({
    actorId: actor.id,
    actorRole: actor.role,
    action: 'leave_reviewed',
    entityType: 'Leave',
    entityId: String(leave._id),
    distributorId: leave.distributorId,
    meta: { status: input.status, agentId: String(leave.agentId) },
  });

  return leave;
}
