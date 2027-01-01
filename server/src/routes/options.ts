import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { AppError } from '../middleware/errors.js';
import { requireRole } from '../middleware/requireRole.js';
import { validateBody } from '../middleware/validate.js';
import {
  listOptions,
  OPTION_CATEGORIES,
  type OptionCategory,
} from '../repositories/options.js';
import {
  addDropdownOption,
  patchDropdownOption,
  removeDropdownOption,
} from '../services/options.js';

export const optionsRouter = Router();

optionsRouter.use(requireAuth);

const categoryEnum = z.enum(OPTION_CATEGORIES);

optionsRouter.get('/', async (req, res, next) => {
  try {
    const parsedCat = categoryEnum.safeParse(req.query.category);
    if (!parsedCat.success) {
      throw new AppError(400, 'INVALID_CATEGORY', 'Invalid option category.');
    }
    const activeOnly = req.query.active === '1' || req.query.active === 'true';
    if (!activeOnly && req.user!.role !== 'Admin') {
      throw new AppError(403, 'FORBIDDEN', 'Only Admins can view inactive options.');
    }

    const options = await listOptions(parsedCat.data as OptionCategory, activeOnly);
    res.json({ options });
  } catch (err) {
    next(err);
  }
});

const createOptionSchema = z.object({
  category: categoryEnum,
  name: z.string().optional().default(''),
});

optionsRouter.post(
  '/',
  requireRole('Admin'),
  validateBody(createOptionSchema),
  async (req, res, next) => {
    try {
      const option = await addDropdownOption(req.body.category, req.body.name);
      res.status(201).json({ option });
    } catch (err) {
      next(err);
    }
  }
);

const patchOptionSchema = z.object({
  name: z.string().optional(),
  active: z.boolean().optional(),
  is_closing: z.boolean().optional(),
});

optionsRouter.patch(
  '/:id',
  requireRole('Admin'),
  validateBody(patchOptionSchema),
  async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        throw new AppError(400, 'INVALID_ID', 'Invalid option ID.');
      }
      const option = await patchDropdownOption(id, req.body);
      res.json({ option });
    } catch (err) {
      next(err);
    }
  }
);

optionsRouter.delete('/:id', requireRole('Admin'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError(400, 'INVALID_ID', 'Invalid option ID.');
    }
    await removeDropdownOption(id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});
