import type { Request, Response } from 'express';
import { rateLimit } from 'express-rate-limit';
import { env } from '../../config/env/index.js';

const WINDOW_MS = 15 * 60 * 1000;

/** Answers in the API's usual JSON shape, saying how long to wait. */
function tooMany(req: Request, res: Response) {
  const resetTime = (req as Request & { rateLimit?: { resetTime?: Date } }).rateLimit?.resetTime;
  const minutes = resetTime ? Math.max(1, Math.ceil((resetTime.getTime() - Date.now()) / 60000)) : 15;
  res.status(429).json({
    error: `Too many attempts. Please try again in ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}.`,
    code: 'TOO_MANY_REQUESTS',
  });
}

const common = { windowMs: WINDOW_MS, standardHeaders: 'draft-8' as const, legacyHeaders: false, handler: tooMany };

// General limit for all API routes.
export const apiRateLimiter = rateLimit({ ...common, limit: 300 });

// Stricter limit for login and sign-up, to slow down password guessing.
export const authRateLimiter = rateLimit({ ...common, limit: env.AUTH_RATE_LIMIT, skipSuccessfulRequests: true });

// Sending one-time codes: every request counts, so nobody can flood inboxes from one device.
export const otpSendLimiter = rateLimit({ ...common, limit: env.OTP_SEND_RATE_LIMIT });

// Checking one-time codes: wrong codes count, across all accounts, on top of the per-code lock.
export const otpVerifyLimiter = rateLimit({
  ...common,
  limit: env.OTP_VERIFY_RATE_LIMIT,
  skipSuccessfulRequests: true,
});
