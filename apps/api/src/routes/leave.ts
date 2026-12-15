import { Router } from 'express';
import { asyncHandler } from '../lib/asyncHandler.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody, validateParams, validateQuery } from '../middleware/validate.js';
import {
  createLeaveSchema,
  leaveIdParamsSchema,
  managerLeaveQuerySchema,
  myLeaveQuerySchema,
  reviewLeaveSchema,
} from '../schemas/leave.js';
import {
  applyLeaveHandler,
  cancelMyLeaveHandler,
  listLeavesForManagerHandler,
  listMyLeavesHandler,
  reviewLeaveHandler,
} from '../controllers/leaveController.js';

export const leaveRouter = Router();

leaveRouter.get(
  '/leaves/my',
  requireAuth,
  requireRole('agent'),
  validateQuery(myLeaveQuerySchema),
  asyncHandler(listMyLeavesHandler),
);
leaveRouter.post(
  '/leaves',
  requireAuth,
  requireRole('agent'),
  validateBody(createLeaveSchema),
  asyncHandler(applyLeaveHandler),
);
leaveRouter.delete(
  '/leaves/:id',
  requireAuth,
  requireRole('agent'),
  validateParams(leaveIdParamsSchema),
  asyncHandler(cancelMyLeaveHandler),
);
leaveRouter.get(
  '/manager/leaves',
  requireAuth,
  requireRole('manager', 'distributor'),
  validateQuery(managerLeaveQuerySchema),
  asyncHandler(listLeavesForManagerHandler),
);
leaveRouter.post(
  '/manager/leaves/:id/review',
  requireAuth,
  requireRole('manager', 'distributor'),
  validateParams(leaveIdParamsSchema),
  validateBody(reviewLeaveSchema),
  asyncHandler(reviewLeaveHandler),
);
