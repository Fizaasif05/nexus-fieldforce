import type { Response } from 'express';
import { AppError } from '../lib/errors.js';
import type { AuthedRequest } from '../middleware/auth.js';
import type { AgentDashboardQuery } from '../schemas/agentDashboard.js';
import { getAgentDashboard } from '../services/agentDashboardService.js';

export async function agentDashboardHandler(
  req: AuthedRequest & { query: AgentDashboardQuery },
  res: Response,
) {
  if (!req.user) throw new AppError('Unauthorized', 401, 'UNAUTHORIZED');
  const dashboard = await getAgentDashboard(req.query.period, req.user);
  res.status(200).json({ success: true, data: { dashboard } });
}
