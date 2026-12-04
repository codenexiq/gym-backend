import { z } from 'zod';

// Reused rules so register and reset share the same password policy.
const email = z.email().max(255).trim().toLowerCase();
const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(100, 'Password is too long');

export const verifyEmailSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{4}$/, 'Enter the 4-digit code'),
});

export const registerSchema = z.object({
  fullName: z.string().min(2, 'Please enter your name').max(150).trim(),
  email,
  password,
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required').max(100),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});

export const forgotPasswordSchema = z.object({ email });

// The emailed 4-digit code, with the email it was sent to.
const resetCode = z.string().regex(/^\d{4}$/, 'Enter the 4-digit code');
export const verifyResetCodeSchema = z.object({ email, code: resetCode });
// The one-time ticket returned by the code check, not the code itself.
export const resetPasswordSchema = z.object({ email, resetToken: z.string().min(20).max(200), password });

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RefreshInput = z.infer<typeof refreshSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
