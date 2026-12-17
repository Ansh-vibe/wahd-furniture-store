import type { RequestHandler, Response } from 'express';
import { getEnv } from '../config/env.js';
import { AppError, prisma, verifyAccessToken } from '../utils/core.js';

export interface AuthenticatedUser { id: string; name: string; email: string; role: 'USER' | 'ADMIN' }
const BEARER = /^Bearer ([A-Za-z0-9._-]+)$/;

// Role is re-read from DB on every request so demotions take effect immediately.
export const requireAuth: RequestHandler = async (req, _res, next) => {
  const token = BEARER.exec(req.headers.authorization ?? '')?.[1];
  if (!token) return next(new AppError(401, 'UNAUTHORIZED', 'Authentication required'));
  let subject: string;
  try { subject = verifyAccessToken(token, getEnv().JWT_SECRET).sub; }
  catch { return next(new AppError(401, 'UNAUTHORIZED', 'Invalid or expired token')); }
  const user = await prisma.user.findUnique({ where: { id: subject }, select: { id: true, name: true, email: true, role: true } });
  if (!user) return next(new AppError(401, 'UNAUTHORIZED', 'Account no longer exists'));
  _res.locals.user = user;
  next();
};

export const requireAdmin: RequestHandler = (_req, res, next) => {
  if (currentUser(res).role !== 'ADMIN') return next(new AppError(403, 'FORBIDDEN', 'Administrator access required'));
  next();
};

export function currentUser(res: Response): AuthenticatedUser { return res.locals.user as AuthenticatedUser; }
