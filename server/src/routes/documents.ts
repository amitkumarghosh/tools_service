import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { AppError } from '../middleware/errors.js';
import { findDocumentById } from '../repositories/documents.js';
import { extractKeyFromUrl, signDownloadUrl } from '../s3.js';

export const documentsRouter = Router();

documentsRouter.use(requireAuth);

documentsRouter.get('/:id/download', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError(400, 'INVALID_ID', 'Invalid document ID.');
    }

    const doc = await findDocumentById(id);
    if (!doc) {
      throw new AppError(404, 'NOT_FOUND', 'Document not found.');
    }

    const inlineRequested = req.query.inline === '1' || req.query.inline === 'true';
    const key = extractKeyFromUrl(doc.file_url);
    const signedUrl = await signDownloadUrl(
      key,
      doc.filename,
      doc.content_type,
      inlineRequested
    );

    res.redirect(302, signedUrl);
  } catch (err) {
    next(err);
  }
});
