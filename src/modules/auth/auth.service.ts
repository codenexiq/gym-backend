import { randomInt, timingSafeEqual } from 'node:crypto';
import { and, desc, eq, gt, isNull } from 'drizzle-orm';
import { env } from '../../config/env/index.js';
import { db } from '../../db/client/index.js';
import { isDuplicateKeyError } from '../../db/errors.js';
import {
  emailVerificationCodes,
  passwordResetTokens,
  refreshTokens,
  users,
} from '../../db/schema/index.js';
import {
  generateRefreshToken,
  hashPassword,
  hashToken,
  verifyPassword,
} from '../../lib/crypto/index.js';
import { badRequest, conflict, HttpError, unauthorized } from '../../lib/http-error/index.js';
import { signAccessToken } from '../../lib/jwt/index.js';
import type { LoginInput, RegisterInput } from './auth.schemas.js';

const REFRESH_TOKEN_TTL_DAYS = 30;

export type DeviceContext = {
  deviceName?: string | undefined;
  ipAddress?: string | undefined;
  userAgent?: string | undefined;
};

export type PublicUser = {
  id: string;
  email: string;
  fullName: string;
  role: string;
};

export type AuthResult = {
  user: PublicUser;
  accessToken: string;
  refreshToken: string;
};

function toPublicUser(row: typeof users.$inferSelect): PublicUser {
  return { id: row.publicId, email: row.email, fullName: row.fullName, role: row.role };
}

async function issueTokens(
  user: typeof users.$inferSelect,
  device: DeviceContext,
): Promise<AuthResult> {
  const accessToken = await signAccessToken({ sub: user.publicId, role: user.role });
  const refreshToken = generateRefreshToken();
  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);

  await db.insert(refreshTokens).values({
    userId: user.id,
    tokenHash: hashToken(refreshToken),
    deviceName: device.deviceName ?? null,
    ipAddress: device.ipAddress ?? null,
    userAgent: device.userAgent ?? null,
    expiresAt,
  });

  return { user: toPublicUser(user), accessToken, refreshToken };
}

export async function register(input: RegisterInput, device: DeviceContext): Promise<AuthResult> {
  const passwordHash = await hashPassword(input.password);
  try {
    const result = await db.insert(users).values({
      email: input.email,
      passwordHash,
      fullName: input.fullName,
      // Testing without email delivery: treat the address as verified straight away.
      ...(env.AUTO_VERIFY_EMAIL ? { emailVerifiedAt: new Date() } : {}),
    });
    const id = Number(result[0].insertId);
    const [created] = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return issueTokens(created!, device);
  } catch (err) {
    // Duplicate email: unique index violation. Generic message to avoid revealing registered emails.
    if (isDuplicateKeyError(err)) {
      throw conflict('An account with these details already exists');
    }
    throw err;
  }
}

export async function login(input: LoginInput, device: DeviceContext): Promise<AuthResult> {
  const [user] = await db.select().from(users).where(eq(users.email, input.email)).limit(1);

  // Verify a hash even when the user is missing, so response time does not reveal valid emails.
  const hash = user?.passwordHash ?? '$2b$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinva';
  const passwordOk = await verifyPassword(input.password, hash);

  if (!user || !passwordOk || user.status !== 'active') {
    throw unauthorized('Invalid email or password');
  }

  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));
  return issueTokens(user, device);
}

export async function refresh(token: string, device: DeviceContext): Promise<AuthResult> {
  const tokenHash = hashToken(token);
  const [row] = await db
    .select()
    .from(refreshTokens)
    .where(
      and(
        eq(refreshTokens.tokenHash, tokenHash),
        isNull(refreshTokens.revokedAt),
        gt(refreshTokens.expiresAt, new Date()),
      ),
    )
    .limit(1);

  if (!row) throw unauthorized('Invalid or expired session');

  const [user] = await db.select().from(users).where(eq(users.id, row.userId)).limit(1);
  if (!user || user.status !== 'active') throw unauthorized('Invalid or expired session');

  // Rotate: revoke the used token and issue a new one, so a stolen token works only once.
  await db
    .update(refreshTokens)
    .set({ revokedAt: new Date() })
    .where(eq(refreshTokens.id, row.id));

  return issueTokens(user, device);
}

export async function logout(token: string): Promise<void> {
  await db
    .update(refreshTokens)
    .set({ revokedAt: new Date() })
    .where(and(eq(refreshTokens.tokenHash, hashToken(token)), isNull(refreshTokens.revokedAt)));
}

export const RESET_CODE_TTL_MINUTES = 15;
const MAX_RESET_ATTEMPTS = 5;
/** A new code (and email) at most this often per account, so nobody can flood an inbox. */
const CODE_COOLDOWN_MS = 60 * 1000;

const newCode = () => String(randomInt(0, 10000)).padStart(4, '0'); // 4 digits, as in the design

/** Compares two hex hashes in constant time. */
function sameHash(a: string, b: string): boolean {
  const left = Buffer.from(a, 'hex');
  const right = Buffer.from(b, 'hex');
  return left.length === right.length && timingSafeEqual(left, right);
}

/**
 * Creates a reset code for the account with this email. Returns null when there is no such
 * account, or when a code was sent less than a minute ago; the caller answers the same either
 * way, so it never reveals whether an email is registered.
 */
export async function requestPasswordReset(
  email: string,
): Promise<{ code: string; email: string; name: string } | null> {
  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (!user) return null;

  const [latest] = await db
    .select({ createdAt: passwordResetTokens.createdAt })
    .from(passwordResetTokens)
    .where(eq(passwordResetTokens.userId, user.id))
    .orderBy(desc(passwordResetTokens.createdAt))
    .limit(1);
  if (latest && Date.now() - latest.createdAt.getTime() < CODE_COOLDOWN_MS) return null;

  const code = newCode();
  const expiresAt = new Date(Date.now() + RESET_CODE_TTL_MINUTES * 60 * 1000);

  // Invalidate any earlier unused codes, then store only the hash of the new one.
  await db
    .update(passwordResetTokens)
    .set({ usedAt: new Date() })
    .where(and(eq(passwordResetTokens.userId, user.id), isNull(passwordResetTokens.usedAt)));

  await db.insert(passwordResetTokens).values({
    userId: user.id,
    tokenHash: hashToken(code),
    expiresAt,
  });

  return { code, email: user.email, name: user.fullName };
}

const invalidResetCode = () => unauthorized('Invalid or expired code. Please request a new one.');

/**
 * Finds the member's active reset code and checks it. A wrong code counts as a guess, and the
 * code stops working after a few, so the 10,000 possible codes cannot be tried one by one.
 */
async function checkResetCodeRow(email: string, code: string) {
  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (!user) throw invalidResetCode();

  const [row] = await db
    .select()
    .from(passwordResetTokens)
    .where(
      and(
        eq(passwordResetTokens.userId, user.id),
        isNull(passwordResetTokens.usedAt),
        gt(passwordResetTokens.expiresAt, new Date()),
      ),
    )
    .orderBy(desc(passwordResetTokens.createdAt))
    .limit(1);
  if (!row || row.attempts >= MAX_RESET_ATTEMPTS) throw invalidResetCode();

  if (!sameHash(row.tokenHash, hashToken(code))) {
    const attempts = row.attempts + 1;
    await db
      .update(passwordResetTokens)
      .set({ attempts, ...(attempts >= MAX_RESET_ATTEMPTS ? { usedAt: new Date() } : {}) })
      .where(eq(passwordResetTokens.id, row.id));
    throw attempts >= MAX_RESET_ATTEMPTS
      ? unauthorized('Too many wrong codes. Please request a new one.')
      : unauthorized('Incorrect code. Please try again.');
  }
  return { user, row };
}

/** Checks a reset code without using it, so the app can confirm it before asking for a password. */
export async function verifyResetCode(email: string, code: string): Promise<void> {
  await checkResetCodeRow(email, code);
}

/** Checks the emailed code for that account and sets the new password. Also logs out all devices. */
export async function resetPassword(email: string, code: string, newPassword: string): Promise<void> {
  const { user, row } = await checkResetCodeRow(email, code);

  const passwordHash = await hashPassword(newPassword);
  await db.update(users).set({ passwordHash }).where(eq(users.id, user.id));
  await db
    .update(passwordResetTokens)
    .set({ usedAt: new Date() })
    .where(eq(passwordResetTokens.id, row.id));
  // Force re-login everywhere after a password change.
  await db
    .update(refreshTokens)
    .set({ revokedAt: new Date() })
    .where(and(eq(refreshTokens.userId, user.id), isNull(refreshTokens.revokedAt)));
}

export const VERIFICATION_CODE_TTL_MINUTES = 10;
const MAX_VERIFICATION_ATTEMPTS = 5;

async function requireUserByPublicId(publicId: string): Promise<typeof users.$inferSelect> {
  const [user] = await db.select().from(users).where(eq(users.publicId, publicId)).limit(1);
  if (!user) throw unauthorized('Account not found');
  return user;
}

/**
 * Creates a 4-digit email verification code for the "Check your inbox" screen and returns it with
 * the address, so the caller can email it. Null when the email is already verified.
 */
export async function sendEmailVerification(
  publicId: string,
): Promise<{ code: string; email: string; name: string } | null> {
  const user = await requireUserByPublicId(publicId);
  if (user.emailVerifiedAt) return null; // Already verified; nothing to send.

  const [latest] = await db
    .select({ createdAt: emailVerificationCodes.createdAt })
    .from(emailVerificationCodes)
    .where(eq(emailVerificationCodes.userId, user.id))
    .orderBy(desc(emailVerificationCodes.createdAt))
    .limit(1);
  if (latest && Date.now() - latest.createdAt.getTime() < CODE_COOLDOWN_MS) {
    throw new HttpError(429, 'A code was just sent. Please wait a minute before asking for another.');
  }

  const code = newCode();
  const expiresAt = new Date(Date.now() + VERIFICATION_CODE_TTL_MINUTES * 60 * 1000);

  // Invalidate earlier unused codes, then store only the hash of the new one.
  await db
    .update(emailVerificationCodes)
    .set({ usedAt: new Date() })
    .where(
      and(eq(emailVerificationCodes.userId, user.id), isNull(emailVerificationCodes.usedAt)),
    );
  await db.insert(emailVerificationCodes).values({
    userId: user.id,
    codeHash: hashToken(code),
    expiresAt,
  });

  return { code, email: user.email, name: user.fullName };
}

/** Confirms the 4-digit code and marks the email verified. */
export async function verifyEmail(publicId: string, code: string): Promise<void> {
  const user = await requireUserByPublicId(publicId);
  if (user.emailVerifiedAt) return; // Idempotent: already verified.

  const [row] = await db
    .select()
    .from(emailVerificationCodes)
    .where(
      and(
        eq(emailVerificationCodes.userId, user.id),
        isNull(emailVerificationCodes.usedAt),
        gt(emailVerificationCodes.expiresAt, new Date()),
      ),
    )
    .limit(1);

  if (!row) throw badRequest('No active code. Please request a new one.');
  if (row.attempts >= MAX_VERIFICATION_ATTEMPTS) {
    throw badRequest('Too many attempts. Please request a new code.');
  }

  if (row.codeHash !== hashToken(code)) {
    await db
      .update(emailVerificationCodes)
      .set({ attempts: row.attempts + 1 })
      .where(eq(emailVerificationCodes.id, row.id));
    throw badRequest('Incorrect code. Please try again.');
  }

  await db
    .update(emailVerificationCodes)
    .set({ usedAt: new Date() })
    .where(eq(emailVerificationCodes.id, row.id));
  await db.update(users).set({ emailVerifiedAt: new Date() }).where(eq(users.id, user.id));
}
