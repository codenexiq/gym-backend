import type { ErrorRequestHandler } from 'express';
import { isProduction } from '../../config/env/index.js';

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  req.log.error({ err }, 'Unhandled error');
  const status = typeof err?.status === 'number' ? err.status : 500;
  // Do not leak internal error details in production.
  const message =
    status < 500 || !isProduction ? (err?.message ?? 'Error') : 'Internal server error';
  res.status(status).json({ error: message });
};
