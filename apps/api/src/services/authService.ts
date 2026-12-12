import { AppError } from '../lib/errors.js';
import { hashPassword, verifyPassword } from '../lib/password.js';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../lib/jwt.js';
import { User, AuditLog } from '../models/index.js';
import type { LoginInput, RegisterUserInput } from '../schemas/auth.js';
import type { AuthUser } from '../middleware/auth.js';
import type { Role } from '@nexus/shared-types';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface SafeUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  distributorId: string | null;
  isActive: boolean;
}

type UserRecord = {
  _id: unknown;
  name: string;
  email: string;
  phone: string;
  role: Role;
  distributorId?: unknown;
  isActive: boolean;
  tokenVersion?: number;
  passwordHash?: string;
  lastLoginAt?: Date | null;
  save: () => Promise<unknown>;
};

function toSafeUser(u: UserRecord): SafeUser {
  return {
    id: String(u._id),
    name: u.name,
    email: u.email,
    phone: u.phone,
    role: u.role,
    distributorId: u.distributorId ? String(u.distributorId) : null,
    isActive: u.isActive,
  };
}

function issueTokens(
  user: Pick<UserRecord, '_id' | 'role' | 'distributorId' | 'tokenVersion'>,
): AuthTokens {
  const base = {
    sub: String(user._id),
    role: user.role,
    distributorId: user.distributorId ? String(user.distributorId) : null,
  };
  return {
    accessToken: signAccessToken(base),
    refreshToken: signRefreshToken({ ...base, tokenVersion: user.tokenVersion ?? 0 }),
  };
}

export async function login(input: LoginInput, meta: { ip?: string; userAgent?: string }) {
  const user = (await User.findOne({ email: input.email.toLowerCase() }).select(
    '+passwordHash',
  )) as UserRecord | null;
  if (!user || !user.isActive) {
    await AuditLog.create({
      actorId: user?._id ?? null,
      actorRole: user?.role,
      action: 'login_failed',
      entityType: 'User',
      entityId: user ? String(user._id) : undefined,
      distributorId: user?.distributorId ?? null,
      meta: { reason: 'invalid_credentials' },
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }
  const ok = await verifyPassword(input.password, String(user.passwordHash ?? ''));
  if (!ok) {
    await AuditLog.create({
      actorId: user._id,
      actorRole: user.role,
      action: 'login_failed',
      entityType: 'User',
      entityId: String(user._id),
      distributorId: user.distributorId ?? null,
      meta: { reason: 'invalid_credentials' },
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  user.lastLoginAt = new Date();
  await user.save();

  await AuditLog.create({
    actorId: user._id,
    actorRole: user.role,
    action: 'login_success',
    entityType: 'User',
    entityId: String(user._id),
    distributorId: user.distributorId ?? null,
    ip: meta.ip,
    userAgent: meta.userAgent,
  });

  const tokens = issueTokens(user);
  return { user: toSafeUser(user), tokens };
}

export async function refresh(refreshToken: string) {
  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw new AppError('Invalid refresh token', 401, 'INVALID_REFRESH_TOKEN');
  }
  const user = (await User.findById(payload.sub)) as UserRecord | null;
  if (!user || !user.isActive) {
    throw new AppError('Invalid refresh token', 401, 'INVALID_REFRESH_TOKEN');
  }
  const currentVersion = user.tokenVersion ?? 0;
  if (payload.tokenVersion !== currentVersion) {
    throw new AppError('Invalid refresh token', 401, 'INVALID_REFRESH_TOKEN');
  }
  // Rotate refresh token on use.
  user.tokenVersion = currentVersion + 1;
  await user.save();
  const tokens = issueTokens(user);
  return { user: toSafeUser(user), tokens };
}

export async function logout(userId: string) {
  const user = (await User.findById(userId)) as UserRecord | null;
  if (!user) return;
  user.tokenVersion = (user.tokenVersion ?? 0) + 1;
  await user.save();
  await AuditLog.create({
    actorId: user._id,
    actorRole: user.role,
    action: 'logout',
    entityType: 'User',
    entityId: String(user._id),
    distributorId: user.distributorId ?? null,
  });
}

export async function getMe(userId: string) {
  const user = (await User.findById(userId)) as UserRecord | null;
  if (!user || !user.isActive) throw new AppError('Unauthorized', 401, 'UNAUTHORIZED');
  return toSafeUser(user);
}

export async function registerUser(input: RegisterUserInput, actor: AuthUser) {
  if (actor.role === 'manager') {
    if (input.role !== 'agent')
      throw new AppError('Managers can only create agents', 403, 'FORBIDDEN');
    if (!actor.distributorId)
      throw new AppError('Manager missing distributor scope', 403, 'FORBIDDEN');
    if (input.distributorId && input.distributorId !== actor.distributorId) {
      throw new AppError('Cannot create user for another distributor', 403, 'FORBIDDEN');
    }
  } else if (actor.role === 'distributor') {
    if (!['agent', 'manager'].includes(input.role)) {
      throw new AppError('Distributors can only create managers or agents', 403, 'FORBIDDEN');
    }
  } else {
    throw new AppError('Forbidden', 403, 'FORBIDDEN');
  }

  // @ts-ignore
  const existing = await User.findOne({ email: input.email.toLowerCase() });
  if (existing) throw new AppError('Email already in use', 409, 'EMAIL_IN_USE');

  const passwordHash = await hashPassword(input.password);
  const distributorId =
    actor.role === 'manager'
      ? actor.distributorId
      : (input.distributorId ?? actor.distributorId ?? null);

  const user = (await User.create({
    name: input.name,
    email: input.email.toLowerCase(),
    phone: input.phone,
    passwordHash,
    role: input.role,
    distributorId,
    isActive: true,
  })) as unknown as UserRecord;

  await AuditLog.create({
    actorId: actor.id,
    actorRole: actor.role,
    action: 'user_created',
    entityType: 'User',
    entityId: String(user._id),
    distributorId: user.distributorId ?? null,
    meta: { role: user.role },
  });

  return toSafeUser(user);
}
export async function deleteUser(userId: string, actor: AuthUser) {
  if (actor.role === 'agent') throw new AppError('Forbidden', 403, 'FORBIDDEN');
  if (actor.id === userId)
    throw new AppError('You cannot delete your own account', 400, 'INVALID_OPERATION');
  const target = (await User.findById(userId)) as UserRecord | null;
  if (!target) throw new AppError('User not found', 404, 'NOT_FOUND');
  if (target.role !== 'agent')
    throw new AppError('Only agent accounts can be deleted', 400, 'INVALID_OPERATION');
  if (actor.role === 'manager') {
    if (!actor.distributorId || String(target.distributorId ?? '') !== actor.distributorId) {
      throw new AppError('Forbidden', 403, 'FORBIDDEN');
    }
  } else if (actor.role === 'distributor') {
    if (actor.distributorId && String(target.distributorId ?? '') !== actor.distributorId) {
      throw new AppError('Forbidden', 403, 'FORBIDDEN');
    }
  }
  await User.deleteOne({ _id: userId });
  await AuditLog.create({
    actorId: actor.id,
    actorRole: actor.role,
    action: 'user_deleted',
    entityType: 'User',
    entityId: userId,
    distributorId: target.distributorId ?? null,
    meta: { role: target.role, email: target.email },
  });
}
