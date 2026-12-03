import type { NextFunction, Response } from 'express';
import type { AuthenticatedAdminProfile } from '../db/withRlsContext.ts';
import type { AuthenticatedRequest } from './requireAuth.ts';

export type AdminPermissionFlag = keyof Pick<
  AuthenticatedAdminProfile,
  'canApproveTrials' | 'canIssueDocuments' | 'canManageAdmins'
>;

export function requireRole(...allowedRoles: Array<'intern' | 'admin'>) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    const authUser = req.authUser;
    if (!authUser) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    if (authUser.accountStatus !== 'Active') {
      res.status(403).json({ error: 'Account has been deactivated.' });
      return;
    }

    if (!allowedRoles.includes(authUser.role)) {
      res.status(403).json({ error: 'Insufficient role permissions.' });
      return;
    }

    next();
  };
}

export function requireAdminPermission(permission: AdminPermissionFlag) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    const authUser = req.authUser;
    if (!authUser) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    if (authUser.role !== 'admin' || !authUser.adminProfile) {
      res.status(403).json({ error: 'Admin privileges required.' });
      return;
    }

    if (!authUser.adminProfile[permission]) {
      res.status(403).json({
        error: 'Your admin account lacks the required governance permission.',
      });
      return;
    }

    next();
  };
}
