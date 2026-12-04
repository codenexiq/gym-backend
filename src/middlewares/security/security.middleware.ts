import helmet from 'helmet';
import cors from 'cors';
import { env } from '../../config/env/index.js';

export const securityHeaders = helmet();

// Native mobile apps do not send an Origin header, so CORS only matters for web clients.
export const corsPolicy = cors({
  origin: env.CORS_ORIGINS.length > 0 ? env.CORS_ORIGINS : false,
  credentials: false,
});
