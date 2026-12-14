import type { Request, Response, NextFunction } from 'express';
import { AppError } from '../lib/errors.js';
import type { Role } from '@nexus/shared-types';

// Module names for permission checking
export type Module = 'agents' | 'routes' | 'shops' | 'live-agents' | 'settings' | 'reports';

export type Permission = 'read' | 'write';

// Default permissions - current access levels
// These are the baseline permissions that should never be removed
const defaultPermissions: Record<Module, Permission> = {
  agents: 'read',
  routes: 'read',
  shops: 'read',
  'live-agents': 'read',
  settings: 'read',
  reports: 'read',
};

/**
 * Check if a user has a specific permission for a module.
 * Returns true if the user has the permission, false if denied (403).
 */
export function checkPermission(
  req: import('express').Request,
  module: Module,
  permission: Permission,
): boolean {
  if (!req.user) return false;

  const userRole = req.user.role;

  // Check default permissions first
  if (defaultPermissions[module] === permission) {
    // Everyone gets the default - but managers can override
    if (userRole === 'manager') return true;
    return userRole === 'distributor'; // distributors get default too
  }

  // Check configured permissions (would come from DB/config)
  // For now, use role-based defaults
  if (permission === 'read') {
    return userRole === 'manager' || userRole === 'distributor';
  } else {
    return userRole === 'manager';
  }
}

/**
 * Middleware that checks module permissions and returns 403 if denied.
 * Usage: requirePermission('agents', 'read') or requirePermission('agents', 'write')
 */
export function requirePermission(module: Module, permission: Permission) {
  return (req: import('express').Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new AppError('Unauthorized', 401, 'UNAUTHORIZED'));
    }

    if (!checkPermission(req, module, permission)) {
      return next(
        new AppError(`Insufficient permission to ${permission} ${module}`, 403, 'FORBIDDEN'),
      );
    }

    next();
  };
}
EOF;
