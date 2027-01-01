import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import {
  clearAuthCookie,
  requireAuth,
  setAuthCookie,
} from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  changePasswordLoggedIn,
  loginUser,
  resetPasswordPublic,
} from '../services/auth.js';

export const authRouter = Router();

const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many attempts. Please try again in 15 minutes.',
      },
    });
  },
});

const loginSchema = z.object({
  username: z.string().optional().default(''),
  password: z.string().optional().default(''),
});

authRouter.post(
  '/login',
  authRateLimiter,
  validateBody(loginSchema),
  async (req, res, next) => {
    try {
      const { user, token } = await loginUser(req.body.username, req.body.password);
      setAuthCookie(res, token);
      res.json({ user });
    } catch (err) {
      next(err);
    }
  }
);

authRouter.post('/logout', requireAuth, (_req, res) => {
  clearAuthCookie(res);
  res.status(204).send();
});

authRouter.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

const resetPasswordSchema = z.object({
  username: z.string().optional(),
  current_password: z.string().optional(),
  new_password: z.string().optional(),
  confirm_password: z.string().optional(),
});

authRouter.post(
  '/reset-password',
  authRateLimiter,
  validateBody(resetPasswordSchema),
  async (req, res, next) => {
    try {
      const message = await resetPasswordPublic(req.body);
      res.json({ message });
    } catch (err) {
      next(err);
    }
  }
);

const changePasswordSchema = z.object({
  current_password: z.string().optional(),
  new_password: z.string().optional(),
  confirm_password: z.string().optional(),
});

authRouter.post(
  '/change-password',
  requireAuth,
  validateBody(changePasswordSchema),
  async (req, res, next) => {
    try {
      const { message, token } = await changePasswordLoggedIn(req.user!.id, req.body);
      setAuthCookie(res, token);
      res.json({ message });
    } catch (err) {
      next(err);
    }
  }
);
