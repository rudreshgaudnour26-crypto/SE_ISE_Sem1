import type { NextFunction, Request, Response } from 'express';
import { AuthError, ForbiddenError } from './errorMiddleware.ts';
import { verifyToken } from '../services/authService.ts';
import { userModel } from '../models/userModel.ts';
import type { UserDTO, UserRole } from '../models/types.ts';

export interface AuthenticatedRequest extends Request {
  user?: UserDTO;
}

export function requireAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    next(new AuthError('Missing Bearer authorization token'));
    return;
  }

  const token = header.slice('Bearer '.length).trim();
  try {
    const payload = verifyToken(token);
    const user = userModel.findById(payload.sub);
    if (!user) {
      next(new AuthError('Account no longer exists'));
      return;
    }
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

export function requireRole(...roles: UserRole[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AuthError('Authentication required'));
      return;
    }
    if (!roles.includes(req.user.role)) {
      next(new ForbiddenError('You do not have permission to perform this action'));
      return;
    }
    next();
  };
}
