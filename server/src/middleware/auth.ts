import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { findUserById, type PublicUser } from '../repositories/users.js';
import { AppError } from './errors.js';

export const AUTH_COOKIE_NAME = 'scm_token';

export interface AuthJwtPayload {
  sub: number;
  ver: number;
}

declare global {
  namespace Express {
    interface Request {
      user?: PublicUser;
    }
  }
}

export function signAuthToken(userId: number, tokenVersion: number): string {
  return jwt.sign({ sub: userId, ver: tokenVersion }, config.jwtSecret, {
    expiresIn: '12h',
  });
}

export function setAuthCookie(res: Response, token: string): void {
  const isSecure =
    config.nodeEnv === 'production' || config.appOrigin.startsWith('https://');
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: isSecure,
    sameSite: 'strict',
    maxAge: 12 * 60 * 60 * 1000,
    path: '/',
  });
}

export function clearAuthCookie(res: Response): void {
  const isSecure =
    config.nodeEnv === 'production' || config.appOrigin.startsWith('https://');
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    secure: isSecure,
    sameSite: 'strict',
    path: '/',
  });
}

export function checkOrigin(req: Request, _res: Response, next: NextFunction): void {
  if (!['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method)) {
    next();
    return;
  }
  if (!config.appOrigin) {
    next();
    return;
  }
  const origin = req.headers.origin;
  if (!origin || origin !== config.appOrigin) {
    next(new AppError(403, 'FORBIDDEN_ORIGIN', 'Invalid request origin.'));
    return;
  }
  next();
}

export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = req.cookies?.[AUTH_COOKIE_NAME] as string | undefined;
    if (!token) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication required.');
    }

    let decoded: AuthJwtPayload;
    try {
      decoded = jwt.verify(token, config.jwtSecret) as unknown as AuthJwtPayload;
    } catch {
      throw new AppError(401, 'UNAUTHORIZED', 'Invalid or expired session.');
    }

    if (typeof decoded.sub !== 'number' || typeof decoded.ver !== 'number') {
      throw new AppError(401, 'UNAUTHORIZED', 'Invalid session token.');
    }

    const user = await findUserById(decoded.sub);
    if (!user || !user.active || decoded.ver !== user.token_version) {
      throw new AppError(401, 'UNAUTHORIZED', 'Session is no longer valid.');
    }

    req.user = {
      id: user.id,
      username: user.username,
      full_name: user.full_name,
      role: user.role,
      email: user.email,
      phone: user.phone,
      active: !!user.active,
      created_at: user.created_at,
    };
    next();
  } catch (err) {
    next(err);
  }
}
