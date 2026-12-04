import type { RequestHandler } from 'express';
import { isDatabaseUp } from './health.service.js';

export const getHealth: RequestHandler = async (_req, res) => {
  const databaseUp = await isDatabaseUp();
  res
    .status(databaseUp ? 200 : 503)
    .json({ status: databaseUp ? 'ok' : 'degraded', database: databaseUp ? 'up' : 'down' });
};
