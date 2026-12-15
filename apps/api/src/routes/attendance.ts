import { Router } from 'express';
import { asyncHandler } from '../lib/asyncHandler.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody, validateQuery } from '../middleware/validate.js';
import { attendanceActionSchema, attendanceHistoryQuerySchema } from '../schemas/attendance.js';
import {
  listMyAttendanceHandler,
  timeInHandler,
  timeOutHandler,
} from '../controllers/attendanceController.js';

export const attendanceRouter = Router();

attendanceRouter.get(
  '/attendance/my',
  requireAuth,
  requireRole('agent'),
  validateQuery(attendanceHistoryQuerySchema),
  asyncHandler(listMyAttendanceHandler),
);
attendanceRouter.post(
  '/attendance/time-in',
  requireAuth,
  requireRole('agent'),
  validateBody(attendanceActionSchema),
  asyncHandler(timeInHandler),
);
attendanceRouter.post(
  '/attendance/time-out',
  requireAuth,
  requireRole('agent'),
  validateBody(attendanceActionSchema),
  asyncHandler(timeOutHandler),
);
