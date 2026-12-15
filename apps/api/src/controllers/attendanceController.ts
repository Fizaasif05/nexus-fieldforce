import type { Response } from 'express';
import { AppError } from '../lib/errors.js';
import type { AuthedRequest } from '../middleware/auth.js';
import type { AttendanceActionInput, AttendanceHistoryQuery } from '../schemas/attendance.js';
import { listMyAttendance, timeIn, timeOut } from '../services/attendanceService.js';

function requireUser(req: AuthedRequest) {
  if (!req.user) throw new AppError('Unauthorized', 401, 'UNAUTHORIZED');
  return req.user;
}

export async function timeInHandler(
  req: AuthedRequest & { body: AttendanceActionInput },
  res: Response,
) {
  const attendance = await timeIn(req.body, requireUser(req));
  res.status(201).json({ success: true, data: { attendance } });
}

export async function timeOutHandler(
  req: AuthedRequest & { body: AttendanceActionInput },
  res: Response,
) {
  const attendance = await timeOut(req.body, requireUser(req));
  res.status(200).json({ success: true, data: { attendance } });
}

export async function listMyAttendanceHandler(
  req: AuthedRequest & { query: AttendanceHistoryQuery },
  res: Response,
) {
  const result = await listMyAttendance(req.query, requireUser(req));
  res.status(200).json({ success: true, data: result });
}
