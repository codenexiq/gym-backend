import { pino } from 'pino';
import { env, isProduction } from '../../config/env/index.js';

export const logger = pino({
  level: env.LOG_LEVEL ?? (isProduction ? 'info' : 'debug'),
  // Never write credentials or tokens to logs.
  redact: {
    paths: ['req.headers.authorization', 'req.headers.cookie', '*.password', '*.token'],
    censor: '[REDACTED]',
  },
  ...(isProduction ? {} : { transport: { target: 'pino-pretty' } }),
});
