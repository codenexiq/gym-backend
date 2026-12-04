import type { Request, RequestHandler } from 'express';
import { env } from '../../config/env/index.js';
import { HttpError } from '../../lib/http-error/index.js';
import { logger } from '../../lib/logger/index.js';
import { mailEnabled, passwordResetCodeMail, sendMail, verificationCodeMail } from '../../lib/mailer/index.js';
import type { DeviceContext } from './auth.service.js';
import * as authService from './auth.service.js';

function deviceFrom(req: Request): DeviceContext {
  return {
    ipAddress: req.ip,
    userAgent: req.get('user-agent') ?? undefined,
    deviceName: typeof req.body?.deviceName === 'string' ? req.body.deviceName : undefined,
  };
}

export const register: RequestHandler = async (req, res) => {
  const result = await authService.register(req.body, deviceFrom(req));
  res.status(201).json(result);
};

export const login: RequestHandler = async (req, res) => {
  const result = await authService.login(req.body, deviceFrom(req));
  res.json(result);
};

export const refresh: RequestHandler = async (req, res) => {
  const result = await authService.refresh(req.body.refreshToken, deviceFrom(req));
  res.json(result);
};

export const logout: RequestHandler = async (req, res) => {
  await authService.logout(req.body.refreshToken);
  res.status(204).send();
};

// Only on a developer's machine without a mail server: the code is returned so the flow can be
// tested. Never in production, and never when the email is really sent (or captured by tests).
const exposeCodes = env.NODE_ENV === 'development' && !mailEnabled;

export const forgotPassword: RequestHandler = async (req, res) => {
  const result = await authService.requestPasswordReset(req.body.email);
  if (result) {
    // Sent in the background, so the response time does not reveal whether the email exists.
    void sendMail(passwordResetCodeMail(result.email, result.name, result.code, authService.RESET_CODE_TTL_MINUTES)).catch(
      (error: unknown) => logger.error({ err: error }, 'Could not send the password reset email'),
    );
  }
  // Same response whether or not the email exists.
  const body: Record<string, unknown> = {
    message: 'If an account exists for that email, a reset code has been sent.',
  };
  // Without a mail server, development returns the code so the flow can still be tested.
  if (exposeCodes && result) body.devCode = result.code;
  res.json(body);
};

export const verifyResetCode: RequestHandler = async (req, res) => {
  const { resetToken } = await authService.verifyResetCode(req.body.email, req.body.code);
  res.json({ message: 'Code confirmed. Choose a new password.', resetToken });
};

export const resetPassword: RequestHandler = async (req, res) => {
  await authService.resetPassword(req.body.email, req.body.resetToken, req.body.password);
  res.json({ message: 'Password updated. Please log in.' });
};

export const sendEmailVerification: RequestHandler = async (req, res) => {
  const result = await authService.sendEmailVerification(req.user!.id);
  if (result) {
    try {
      await sendMail(
        verificationCodeMail(result.email, result.name, result.code, authService.VERIFICATION_CODE_TTL_MINUTES),
      );
    } catch (error) {
      logger.error({ err: error }, 'Could not send the verification email');
      throw new HttpError(502, "We couldn't send the email right now. Please try again in a moment.");
    }
  }
  const body: Record<string, unknown> = { message: 'A verification code has been sent.' };
  // Without a mail server, development returns the code so the flow can still be tested.
  if (exposeCodes && result) body.devCode = result.code;
  res.json(body);
};

export const verifyEmail: RequestHandler = async (req, res) => {
  await authService.verifyEmail(req.user!.id, req.body.code);
  res.json({ message: 'Email verified.' });
};
