import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

export class AppError extends Error {
  constructor(readonly status: number, readonly code: string, message: string, readonly details?: unknown) {
    super(message); this.name = 'AppError';
  }
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
export const prisma = globalForPrisma.prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

export const hashPassword = (password: string) => bcrypt.hash(password, 12);
export const verifyPassword = (password: string, hash: string) => bcrypt.compare(password, hash);
// Decoy hash keeps unknown-email logins timing-similar to wrong-password logins.
export const DECOY_HASH = '$2a$12$C6UzMDM.H6dfI/f/IKcEeO7ZBJXJXJXJXJXJXJXJXJXJXJXJXJXJXJ';

export function signAccessToken(userId: string, secret: string, expiresIn: string): string {
  return jwt.sign({}, secret, { subject: userId, expiresIn: expiresIn as jwt.SignOptions['expiresIn'] });
}
export function verifyAccessToken(token: string, secret: string): { sub: string } {
  const payload = jwt.verify(token, secret);
  if (typeof payload === 'string' || !payload.sub) throw new Error('Invalid token');
  return { sub: payload.sub };
}
export const normalizeEmail = (email: string) => email.trim().toLowerCase();
