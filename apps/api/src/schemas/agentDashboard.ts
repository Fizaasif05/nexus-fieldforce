import { z } from 'zod';

export const agentDashboardQuerySchema = z.object({
  period: z.enum(['week', 'month', 'year']).default('week'),
});

export type AgentDashboardPeriod = z.infer<typeof agentDashboardQuerySchema>['period'];
export type AgentDashboardQuery = z.infer<typeof agentDashboardQuerySchema>;
