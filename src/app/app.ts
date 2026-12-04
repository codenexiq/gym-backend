import express from 'express';
import { pinoHttp } from 'pino-http';
import { env } from '../config/env/index.js';
import { logger } from '../lib/logger/index.js';
import { UPLOADS_DIR } from '../lib/uploads/index.js';
import {
  apiRateLimiter,
  corsPolicy,
  errorHandler,
  notFound,
  securityHeaders,
} from '../middlewares/index.js';
import { healthRouter } from '../modules/health/index.js';
import { apiRouter } from '../routes/index.js';

export const app = express();

app.set('trust proxy', env.TRUST_PROXY);
app.disable('x-powered-by');

app.use(securityHeaders);
app.use(corsPolicy);
app.use(apiRateLimiter);
// Profile photos arrive as base64, so this one route accepts a bigger body. It must come before
// the general parser, which then sees the body is already read and leaves it alone.
app.use('/api/v1/users/me/avatar', express.json({ limit: '5mb' }));
app.use(express.json({ limit: '100kb' }));
app.use(pinoHttp({ logger }));

// Uploaded images. The app (and the web build on another port) loads them, so they may be
// embedded cross-origin; files have random names and are never listed.
app.use(
  '/uploads',
  express.static(UPLOADS_DIR, {
    index: false,
    dotfiles: 'deny',
    maxAge: '7d',
    setHeaders: (res) => res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin'),
  }),
);
app.use('/health', healthRouter);
app.use('/api/v1', apiRouter);

app.use(notFound);
app.use(errorHandler);
