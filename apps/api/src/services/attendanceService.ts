import { AppError } from '../lib/errors.js';
import { Attendance, AuditLog } from '../models/index.js';
import type { AuthUser } from '../middleware/auth.js';
import type { AttendanceActionInput, AttendanceHistoryQuery } from '../schemas/attendance.js';

const ASIA_OFFSET = 5 * 60 * 60 * 1000; // Pakistan Standard Time (UTC+5)

function requireAgentScope(actor: AuthUser) {
  if (actor.role !== 'agent') throw new AppError('Forbidden', 403, 'FORBIDDEN');
  if (!actor.distributorId) throw new AppError('Forbidden', 403, 'FORBIDDEN');
  return actor.distributorId;
}

function resolveTime(at?: string) {
  const time = at ? new Date(at) : new Date();
  if (Number.isNaN(time.getTime())) throw new AppError('Invalid time', 400, 'VALIDATION_ERROR');
  return time;
}

function toDateKey(time: Date) {
  return new Date(time.getTime() + ASIA_OFFSET).toISOString().slice(0, 10);
}

export async function timeIn(input: AttendanceActionInput, actor: AuthUser) {
  const distributorId = requireAgentScope(actor);
  const time = resolveTime(input.at);
  const date = toDateKey(time);
  const existing = await Attendance.findOne({ agentId: actor.id, date }).select('_id').lean();
  if (existing)
    throw new AppError('Attendance already recorded for this date', 409, 'ATTENDANCE_EXISTS');

  const attendance = await Attendance.create({
    agentId: actor.id,
    distributorId,
    date,
    timeIn: time,
    timeOut: null,
  });

  await AuditLog.create({
    actorId: actor.id,
    actorRole: actor.role,
    action: 'attendance_time_in',
    entityType: 'Attendance',
    entityId: String(attendance._id),
    distributorId,
    meta: { date },
  });

  return attendance;
}

export async function timeOut(input: AttendanceActionInput, actor: AuthUser) {
  requireAgentScope(actor);
  const time = resolveTime(input.at);
  const date = toDateKey(time);
  const attendance = await Attendance.findOne({ agentId: actor.id, date });
  if (!attendance) throw new AppError('Attendance record not found', 404, 'NOT_FOUND');
  if (attendance.timeOut)
    throw new AppError('Attendance already closed for this date', 409, 'ATTENDANCE_CLOSED');

  attendance.timeOut = time;
  await attendance.save();

  await AuditLog.create({
    actorId: actor.id,
    actorRole: actor.role,
    action: 'attendance_time_out',
    entityType: 'Attendance',
    entityId: String(attendance._id),
    distributorId: attendance.distributorId,
    meta: { date },
  });

  return attendance;
}

export async function listMyAttendance(input: AttendanceHistoryQuery, actor: AuthUser) {
  requireAgentScope(actor);
  const filter: Record<string, unknown> = { agentId: actor.id };
  if (input.from) {
    const fromKey = toDateKey(new Date(input.from));
    filter.date = {
      ...(typeof filter.date === 'object' && filter.date !== null ? filter.date : {}),
      $gte: fromKey,
    };
  }
  if (input.to) {
    const toKey = toDateKey(new Date(input.to));
    filter.date = {
      ...(typeof filter.date === 'object' && filter.date !== null ? filter.date : {}),
      $lte: toKey,
    };
  }

  const records = await Attendance.find(filter).sort({ date: -1 }).limit(input.limit).lean();
  const today = await Attendance.findOne({ agentId: actor.id, date: toDateKey(new Date()) }).lean();

  return { records, today };
}
