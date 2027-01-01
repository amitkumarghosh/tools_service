import cookieParser from 'cookie-parser';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import helmet from 'helmet';
import { checkOrigin } from './middleware/auth.js';
import { errorHandler } from './middleware/errors.js';
import { authRouter } from './routes/auth.js';
import { callsRouter } from './routes/calls.js';
import { documentsRouter } from './routes/documents.js';
import { healthRouter } from './routes/health.js';
import { optionsRouter } from './routes/options.js';
import { usersRouter } from './routes/users.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use('/api', checkOrigin);

  app.use('/api/health', healthRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/calls', callsRouter);
  app.use('/api/documents', documentsRouter);
  app.use('/api/options', optionsRouter);
  app.use('/api', usersRouter);

  // Serve the built React app (copied to ./public by the Dockerfile).
  const publicDir = path.resolve('public');
  if (fs.existsSync(publicDir)) {
    app.use(express.static(publicDir));
    app.get(/^(?!\/api(\/|$)).*/, (_req, res) => {
      res.sendFile(path.join(publicDir, 'index.html'));
    });
  }

  app.use(errorHandler);
  return app;
}
