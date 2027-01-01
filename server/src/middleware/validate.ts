import type { NextFunction, Request, Response } from 'express';
import type { ZodSchema } from 'zod';
import { AppError } from './errors.js';

export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const firstIssue = result.error.issues[0];
      next(new AppError(400, 'VALIDATION_ERROR', firstIssue?.message || 'Invalid request body.'));
      return;
    }
    req.body = result.data;
    next();
  };
}
