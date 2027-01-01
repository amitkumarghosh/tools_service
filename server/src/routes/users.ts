import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { AppError } from '../middleware/errors.js';
import { requireRole } from '../middleware/requireRole.js';
import { validateBody } from '../middleware/validate.js';
import {
  createUser,
  findUserByUsername,
  listActiveTechnicians,
  listAllUsers,
  setUserActive,
  updateUserPasswordAndBumpVersion,
} from '../repositories/users.js';

export const usersRouter = Router();

usersRouter.use(requireAuth);
usersRouter.use(requireRole('Admin'));

usersRouter.get('/technicians', async (_req, res, next) => {
  try {
    const technicians = await listActiveTechnicians();
    res.json({ technicians });
  } catch (err) {
    next(err);
  }
});

usersRouter.get('/users', async (_req, res, next) => {
  try {
    const users = await listAllUsers();
    res.json({ users });
  } catch (err) {
    next(err);
  }
});

const createUserSchema = z.object({
  full_name: z.string().optional().default(''),
  username: z.string().optional().default(''),
  role: z.enum(['Admin', 'Service_user']).default('Service_user'),
  email: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  password: z.string().optional().default(''),
});

usersRouter.post('/users', validateBody(createUserSchema), async (req, res, next) => {
  try {
    const full_name = req.body.full_name.trim();
    const username = req.body.username.trim();
    const email = req.body.email ? req.body.email.trim() || null : null;
    const phone = req.body.phone ? req.body.phone.trim() || null : null;
    const password = req.body.password;

    if (!full_name || !username || !password) {
      throw new AppError(
        400,
        'MISSING_FIELDS',
        'Full name, username, and password are required.'
      );
    }
    if (password.length < 8) {
      throw new AppError(
        400,
        'PASSWORD_TOO_SHORT',
        'Password must be at least 8 characters.'
      );
    }

    const existing = await findUserByUsername(username);
    if (existing) {
      throw new AppError(409, 'DUPLICATE_USERNAME', 'Username already exists.');
    }

    const password_hash = await bcrypt.hash(password, 12);
    const user = await createUser({
      full_name,
      username,
      role: req.body.role,
      email,
      phone,
      password_hash,
    });
    res.status(201).json({ user });
  } catch (err) {
    next(err);
  }
});

const activeSchema = z.object({
  active: z.boolean(),
});

usersRouter.patch(
  '/users/:username/active',
  validateBody(activeSchema),
  async (req, res, next) => {
    try {
      const target = await findUserByUsername(String(req.params.username));
      if (!target) {
        throw new AppError(404, 'NOT_FOUND', 'User not found.');
      }
      if (target.username.toLowerCase() === 'admin' && !req.body.active) {
        throw new AppError(
          403,
          'CANNOT_DEACTIVATE_ADMIN',
          'The admin account cannot be deactivated.'
        );
      }

      const updated = await setUserActive(target.username, req.body.active);
      res.json({ user: updated });
    } catch (err) {
      next(err);
    }
  }
);

const adminResetSchema = z.object({
  password: z.string().optional().default(''),
});

usersRouter.post(
  '/users/:username/reset-password',
  validateBody(adminResetSchema),
  async (req, res, next) => {
    try {
      const password = req.body.password;
      if (!password || password.length < 8) {
        throw new AppError(
          400,
          'PASSWORD_TOO_SHORT',
          'Password must be at least 8 characters.'
        );
      }

      const target = await findUserByUsername(String(req.params.username));
      if (!target) {
        throw new AppError(404, 'NOT_FOUND', 'User not found.');
      }

      const hash = await bcrypt.hash(password, 12);
      await updateUserPasswordAndBumpVersion(target.id, hash);
      res.json({ message: 'Password updated successfully.' });
    } catch (err) {
      next(err);
    }
  }
);
