import type { RequestHandler } from 'express';
import { unauthorized } from '../../lib/http-error/index.js';
import { verifyAccessToken } from '../../lib/jwt/index.js';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      // The logged-in user, set by `authenticate`. Undefined on public routes.
      user?: { id: string; role: string };
    }
  }
}

/** Requires a valid access token in the Authorization: Bearer header. */
export const authenticate: RequestHandler = async (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    next(unauthorized('Missing access token'));
    return;
  }
  try {
    const payload = await verifyAccessToken(header.slice(7));
    req.user = { id: payload.sub, role: payload.role };
    next();
  } catch {
    next(unauthorized('Invalid or expired access token'));
  }
};
