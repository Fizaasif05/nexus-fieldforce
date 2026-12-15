import { z } from 'zod';
import { objectIdSchema } from '@nexus/shared-types';
import { dateKeySchema } from './attendance.js';

const leaveTypeSchema = z.enum(['casual', 'sick', 'annual', 'unpaid']);
const leaveStatusSchema = z.enum(['Pending', 'Approved', 'Rejected', 'Cancelled']);

export const createLeaveSchema = z
  .object({
    type: leaveTypeSchema,
    startDate: dateKeySchema,
    endDate: dateKeySchema,
    reason: z.string().trim().min(5).max(1000),
  })
  .refine((value) => value.endDate >= value.startDate, {
    message: 'endDate must be on or after startDate',
    path: ['endDate'],
  });

export const myLeaveQuerySchema = z.object({
  status: leaveStatusSchema.optional(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(100),
});

export const managerLeaveQuerySchema = z.object({
  status: leaveStatusSchema.optional(),
  limit: z.coerce.number().int().min(1).max(200).default(100),
});

export const leaveIdParamsSchema = z.object({
  id: objectIdSchema,
});

export const reviewLeaveSchema = z.object({
  status: z.enum(['Approved', 'Rejected']),
  note: z.string().trim().max(1000).optional(),
});

export type CreateLeaveInput = z.infer<typeof createLeaveSchema>;
export type MyLeaveQuery = z.infer<typeof myLeaveQuerySchema>;
export type ManagerLeaveQuery = z.infer<typeof managerLeaveQuerySchema>;
export type ReviewLeaveInput = z.infer<typeof reviewLeaveSchema>;
export type LeaveParams = z.infer<typeof leaveIdParamsSchema>;
