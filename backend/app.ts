import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { env } from './config/env.ts';
import { seedDatabase } from './config/seed.ts';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware.ts';
import apiRouter from './routes/index.ts';

export function createBackendApp(options?: { skipSeed?: boolean }) {
  if (!options?.skipSeed) {
    seedDatabase();
  }

  const app = express();
  app.set('trust proxy', 1);

  app.use(express.json({ limit: '3mb' }));

  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && env.allowedOrigins.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  const avatarUploadsDir = path.resolve(path.dirname(env.databasePath), 'uploads', 'avatars');
  fs.mkdirSync(avatarUploadsDir, { recursive: true });
  app.use(
    '/uploads/avatars',
    express.static(avatarUploadsDir, {
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
      },
    })
  );

  app.use('/api', apiRouter);
  app.use('/api', notFoundHandler);
  app.use(errorHandler);

  return app;
}
