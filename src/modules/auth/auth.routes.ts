import { Router } from 'express';
import { authenticate, authRateLimiter, validate } from '../../middlewares/index.js';
import * as authController from './auth.controller.js';
import {
  forgotPasswordSchema,
  loginSchema,
  refreshSchema,
  registerSchema,
  resetPasswordSchema,
  verifyResetCodeSchema,
  verifyEmailSchema,
} from './auth.schemas.js';

export const authRouter = Router();

// The strict limiter guards the password-guessing surfaces.
authRouter.post('/register', authRateLimiter, validate({ body: registerSchema }), authController.register);
authRouter.post('/login', authRateLimiter, validate({ body: loginSchema }), authController.login);
authRouter.post('/refresh', validate({ body: refreshSchema }), authController.refresh);
authRouter.post('/logout', validate({ body: refreshSchema }), authController.logout);
authRouter.post(
  '/forgot-password',
  authRateLimiter,
  validate({ body: forgotPasswordSchema }),
  authController.forgotPassword,
);
authRouter.post(
  '/reset-password/verify-code',
  authRateLimiter,
  validate({ body: verifyResetCodeSchema }),
  authController.verifyResetCode,
);
authRouter.post(
  '/reset-password',
  authRateLimiter,
  validate({ body: resetPasswordSchema }),
  authController.resetPassword,
);

// Email verification (OTP) for the logged-in user.
authRouter.post('/email/send-code', authenticate, authRateLimiter, authController.sendEmailVerification);
authRouter.post(
  '/email/verify',
  authenticate,
  authRateLimiter,
  validate({ body: verifyEmailSchema }),
  authController.verifyEmail,
);
