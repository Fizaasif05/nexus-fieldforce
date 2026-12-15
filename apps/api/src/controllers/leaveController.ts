import type { Response } from 'express';
import { AppError } from '../lib/errors.js';
import type { AuthedRequest } from '../middleware/auth.js';
import type {
  CreateLeaveInput,
  LeaveParams,
  ManagerLeaveQuery,
  MyLeaveQuery,
  ReviewLeaveInput,
} from '../schemas/leave.js';
import {
  applyLeave,
  cancelMyLeave,
  listLeavesForManager,
  listMyLeaves,
  reviewLeave,
} from '../services/leaveService.js';

function requireUser(req: AuthedRequest) {
  if (!req.user) throw new AppError('Unauthorized', 401, 'UNAUTHORIZED');
  return req.user;
}

export async function applyLeaveHandler(
  req: AuthedRequest & { body: CreateLeaveInput },
  res: Response,
) {
  const leave = await applyLeave(req.body, requireUser(req));
  res.status(201).json({ success: true, data: { leave } });
}

export async function listMyLeavesHandler(
  req: AuthedRequest & { query: MyLeaveQuery },
  res: Response,
) {
  const result = await listMyLeaves(req.query, requireUser(req));
  res.status(200).json({ success: true, data: result });
}

export async function cancelMyLeaveHandler(
  req: AuthedRequest & { params: LeaveParams },
  res: Response,
) {
  const leave = await cancelMyLeave(req.params.id, requireUser(req));
  res.status(200).json({ success: true, data: { leave } });
}

export async function listLeavesForManagerHandler(
  req: AuthedRequest & { query: ManagerLeaveQuery },
  res: Response,
) {
  const leaves = await listLeavesForManager(req.query, requireUser(req));
  res.status(200).json({ success: true, data: { leaves } });
}

export async function reviewLeaveHandler(
  req: AuthedRequest & { params: LeaveParams; body: ReviewLeaveInput },
  res: Response,
) {
  const leave = await reviewLeave(req.params.id, req.body, requireUser(req));
  res.status(200).json({ success: true, data: { leave } });
}
