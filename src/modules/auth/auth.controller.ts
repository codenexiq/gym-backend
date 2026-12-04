import type { Request, RequestHandler } from 'express';
import { isProduction } from '../../config/env/index.js';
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

export const forgotPassword: RequestHandler = async (req, res) => {
  const result = await authService.requestPasswordReset(req.body.email);
  // Same response whether or not the email exists.
  const body: Record<string, unknown> = {
    message: 'If an account exists for that email, a reset code has been sent.',
  };
  // Until email/SMS delivery is configured, return the code in development only so you can test.
  if (!isProduction && result) body.devCode = result.code;
  res.json(body);
};

export const resetPassword: RequestHandler = async (req, res) => {
  await authService.resetPassword(req.body.token, req.body.password);
  res.json({ message: 'Password updated. Please log in.' });
};

export const sendEmailVerification: RequestHandler = async (req, res) => {
  const result = await authService.sendEmailVerification(req.user!.id);
  const body: Record<string, unknown> = { message: 'A verification code has been sent.' };
  // Until email delivery is configured, return the code in development only so you can test.
  if (!isProduction && result) body.devCode = result.code;
  res.json(body);
};

export const verifyEmail: RequestHandler = async (req, res) => {
  await authService.verifyEmail(req.user!.id, req.body.code);
  res.json({ message: 'Email verified.' });
};
