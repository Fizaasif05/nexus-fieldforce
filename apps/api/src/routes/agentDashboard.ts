import { Router } from 'express';
import { asyncHandler } from '../lib/asyncHandler.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateQuery } from '../middleware/validate.js';
import { agentDashboardQuerySchema } from '../schemas/agentDashboard.js';
import { agentDashboardHandler } from '../controllers/agentDashboardController.js';

export const agentDashboardRouter = Router();

agentDashboardRouter.get(
  '/agent/dashboard',
  requireAuth,
  requireRole('agent'),
  validateQuery(agentDashboardQuerySchema),
  asyncHandler(agentDashboardHandler),
);
