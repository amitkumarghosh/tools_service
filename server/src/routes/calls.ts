import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { AppError } from '../middleware/errors.js';
import { requireRole } from '../middleware/requireRole.js';
import { uploadMiddleware } from '../middleware/upload.js';
import { validateBody } from '../middleware/validate.js';
import {
  findCallByUniqueId,
  getCallStats,
  listCalls,
  type JobStatus,
} from '../repositories/calls.js';
import { listDocumentsByUniqueId } from '../repositories/documents.js';
import { getStatusHistoryByUniqueId } from '../repositories/status.js';
import { allocateCall, registerCall } from '../services/calls.js';
import { submitStatusUpdate } from '../services/status.js';

export const callsRouter = Router();

callsRouter.use(requireAuth);

const createCallSchema = z.object({
  customer_mobile: z.string().optional(),
  shop_name: z.string().optional(),
  customer_address: z.string().nullable().optional(),
  machine: z.string().optional(),
  warranty_status: z.string().nullable().optional(),
  commitment_given: z.string().nullable().optional(),
  call_received_by: z.string().nullable().optional(),
});

callsRouter.post('/', validateBody(createCallSchema), async (req, res, next) => {
  try {
    const result = await registerCall(req.body, req.user!.username);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

const VALID_STATUSES = new Set<JobStatus>(['UNASSIGNED', 'PENDING', 'CLOSED']);

callsRouter.get('/', async (req, res, next) => {
  try {
    const scopeRaw = String(req.query.scope ?? 'mine');
    const scope = scopeRaw === 'all' ? 'all' : 'mine';
    if (scope === 'all' && req.user!.role !== 'Admin') {
      throw new AppError(403, 'FORBIDDEN', 'Only Admins can view all calls.');
    }

    const statusParam = typeof req.query.status === 'string' ? req.query.status : '';
    const statuses = statusParam
      .split(',')
      .map((s) => s.trim().toUpperCase())
      .filter((s): s is JobStatus => VALID_STATUSES.has(s as JobStatus));

    const technician =
      typeof req.query.technician === 'string' ? req.query.technician.trim() : undefined;
    const q = typeof req.query.q === 'string' ? req.query.q : undefined;

    const calls = await listCalls({
      scope,
      currentUsername: req.user!.username,
      statuses: statuses.length > 0 ? statuses : undefined,
      technician,
      q,
    });

    res.json({ calls });
  } catch (err) {
    next(err);
  }
});

callsRouter.get('/stats', requireRole('Admin'), async (_req, res, next) => {
  try {
    const stats = await getCallStats();
    res.json(stats);
  } catch (err) {
    next(err);
  }
});

callsRouter.get('/:uniqueId', async (req, res, next) => {
  try {
    const call = await findCallByUniqueId(String(req.params.uniqueId));
    if (!call) {
      throw new AppError(404, 'NOT_FOUND', 'Call not found.');
    }
    res.json({ call });
  } catch (err) {
    next(err);
  }
});

const allocateSchema = z.object({
  username: z.string().min(1, 'Technician username is required.'),
});

callsRouter.post(
  '/:uniqueId/allocate',
  requireRole('Admin'),
  validateBody(allocateSchema),
  async (req, res, next) => {
    try {
      const call = await allocateCall(String(req.params.uniqueId), req.body.username);
      res.json({ call });
    } catch (err) {
      next(err);
    }
  }
);

callsRouter.get('/:uniqueId/history', async (req, res, next) => {
  try {
    const call = await findCallByUniqueId(String(req.params.uniqueId));
    if (!call) {
      throw new AppError(404, 'NOT_FOUND', 'Call not found.');
    }
    if (req.user!.role !== 'Admin' && call.allocated_to_username !== req.user!.username) {
      throw new AppError(403, 'FORBIDDEN', 'You are not authorized to view this history.');
    }
    const history = await getStatusHistoryByUniqueId(String(req.params.uniqueId));
    res.json({ history });
  } catch (err) {
    next(err);
  }
});

const parseMoney = (val: unknown): number => {
  const n = Number(val);
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

callsRouter.post(
  '/:uniqueId/status',
  uploadMiddleware.array('files', 5),
  async (req, res, next) => {
    try {
      const files = (req.files as Express.Multer.File[] | undefined) ?? [];
      const result = await submitStatusUpdate(
        String(req.params.uniqueId),
        req.user!,
        {
          visit_status: req.body.visit_status,
          service_charges: parseMoney(req.body.service_charges),
          spare_charges: parseMoney(req.body.spare_charges),
          additional_spare_charges: parseMoney(req.body.additional_spare_charges),
          call_status: req.body.call_status,
          reason_pending: req.body.reason_pending,
          pending_amount: parseMoney(req.body.pending_amount),
          remarks: req.body.remarks,
        },
        files
      );
      res.json(result);
    } catch (err) {
      next(err);
    }
  }
);

callsRouter.get('/:uniqueId/documents', async (req, res, next) => {
  try {
    const call = await findCallByUniqueId(String(req.params.uniqueId));
    if (!call) {
      throw new AppError(404, 'NOT_FOUND', 'No call found for this Unique ID.');
    }
    const documents = await listDocumentsByUniqueId(String(req.params.uniqueId));
    res.json({ call, documents });
  } catch (err) {
    next(err);
  }
});
