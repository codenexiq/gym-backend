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

/*
 * One-time codes (email verification and password reset).
 *
 * Both kinds follow the same rules:
 *  - 4 digits, stored only as a hash, valid for a few minutes;
 *  - a new code at most once a minute and five times an hour per account;
 *  - three wrong guesses use the code up and lock that account's codes for ten minutes.
 * The routes add per-IP limits on top (see the OTP rate limiters).
 */
export const RESET_CODE_TTL_MINUTES = 15;
export const VERIFICATION_CODE_TTL_MINUTES = 10;
const RESET_TICKET_TTL_MINUTES = 10;
const MAX_CODE_ATTEMPTS = 3;
const CODE_LOCK_MINUTES = 10;
const CODE_COOLDOWN_MS = 60 * 1000;
const MAX_CODES_PER_HOUR = 5;
const HOUR_MS = 60 * 60 * 1000;

const newCode = () => String(randomInt(0, 10000)).padStart(4, '0'); // 4 digits, as in the design

/** Compares two hex hashes in constant time. */
function sameHash(a: string, b: string): boolean {
  const left = Buffer.from(a, 'hex');
  const right = Buffer.from(b, 'hex');
  return left.length === right.length && timingSafeEqual(left, right);
}

const minutesUntil = (time: number) => Math.max(1, Math.ceil((time - Date.now()) / 60000));

const incorrectCode = (left: number) =>
  new HttpError(400, `Incorrect code. ${left} ${left === 1 ? 'try' : 'tries'} left.`, 'INCORRECT_CODE');
const codeExpired = () =>
  new HttpError(410, 'This code has expired or was already used. Request a new one.', 'CODE_EXPIRED');
const codeLocked = (minutes: number) =>
  new HttpError(
    429,
    `Too many incorrect codes. Try again in ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}.`,
    'CODE_LOCKED',
  );

type CodeRow = { createdAt: Date; usedAt: Date | null; attempts: number };

/**
 * Checks the account's recent codes (newest first) against the limits. Returns the reason a new
 * code may not be sent or checked now, or null when everything is fine.
 */
function codeLimits(recent: CodeRow[]): { lockedMinutes?: number; waitMinutes?: number } | null {
  const lockedAt = recent.find((row) => row.attempts >= MAX_CODE_ATTEMPTS && row.usedAt)?.usedAt;
  const lockEnds = lockedAt ? lockedAt.getTime() + CODE_LOCK_MINUTES * 60000 : 0;
  if (lockEnds > Date.now()) return { lockedMinutes: minutesUntil(lockEnds) };

  const latest = recent[0];
  if (latest && Date.now() - latest.createdAt.getTime() < CODE_COOLDOWN_MS) return { waitMinutes: 1 };

  const lastHour = recent.filter((row) => Date.now() - row.createdAt.getTime() < HOUR_MS);
  if (lastHour.length >= MAX_CODES_PER_HOUR) {
    const oldest = lastHour[lastHour.length - 1]!;
    return { waitMinutes: minutesUntil(oldest.createdAt.getTime() + HOUR_MS) };
  }
  return null;
}

/** The lock on an account's codes, if three wrong guesses happened in the last few minutes. */
function lockedMinutes(recent: CodeRow[]): number | null {
  const limits = codeLimits(recent);
  return limits?.lockedMinutes ?? null;
}

const tooSoon = (minutes: number) =>
  new HttpError(
    429,
    minutes <= 1
      ? 'A code was just sent. Please wait a minute before asking for another.'
      : `You've asked for several codes. Try again in ${minutes} minutes.`,
    'TOO_MANY_REQUESTS',
  );

async function recentResetRows(userId: number) {
  return db
    .select()
    .from(passwordResetTokens)
    .where(and(eq(passwordResetTokens.userId, userId), gt(passwordResetTokens.createdAt, new Date(Date.now() - HOUR_MS))))
    .orderBy(desc(passwordResetTokens.createdAt));
}

/**
 * Creates a reset code for the account with this email. Returns null when there is no such
 * account or a limit applies; the caller answers the same either way, so it never reveals
 * whether an email is registered.
 */
export async function requestPasswordReset(
  email: string,
): Promise<{ code: string; email: string; name: string } | null> {
  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (!user) return null;
  if (codeLimits(await recentResetRows(user.id))) return null;

  const code = newCode();
  // Invalidate any earlier unused codes and tickets, then store only the hash of the new code.
  await db
    .update(passwordResetTokens)
    .set({ usedAt: new Date() })
    .where(and(eq(passwordResetTokens.userId, user.id), isNull(passwordResetTokens.usedAt)));
  await db.insert(passwordResetTokens).values({
    userId: user.id,
    tokenHash: hashToken(code),
    expiresAt: new Date(Date.now() + RESET_CODE_TTL_MINUTES * 60000),
  });
  return { code, email: user.email, name: user.fullName };
}

/**
 * Step 2 of "Forgot password": checks the emailed code and swaps it for a one-time reset ticket.
 * The code is used up on the spot, so going back can never reuse it; only the ticket, valid for
 * a few minutes, can set the new password.
 */
export async function verifyResetCode(email: string, code: string): Promise<{ resetToken: string }> {
  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (!user) throw codeExpired();

  const recent = await recentResetRows(user.id);
  const locked = lockedMinutes(recent);
  if (locked) throw codeLocked(locked);

  const row = recent.find((r) => !r.usedAt && !r.verifiedAt && r.expiresAt > new Date());
  if (!row) throw codeExpired();

  if (!sameHash(row.tokenHash, hashToken(code))) {
    const attempts = row.attempts + 1;
    if (attempts >= MAX_CODE_ATTEMPTS) {
      await db.update(passwordResetTokens).set({ attempts, usedAt: new Date() }).where(eq(passwordResetTokens.id, row.id));
      throw codeLocked(CODE_LOCK_MINUTES);
    }
    await db.update(passwordResetTokens).set({ attempts }).where(eq(passwordResetTokens.id, row.id));
    throw incorrectCode(MAX_CODE_ATTEMPTS - attempts);
  }

  const resetToken = generateRefreshToken();
  await db
    .update(passwordResetTokens)
    .set({
      tokenHash: hashToken(resetToken),
      verifiedAt: new Date(),
      attempts: 0,
      expiresAt: new Date(Date.now() + RESET_TICKET_TTL_MINUTES * 60000),
    })
    .where(eq(passwordResetTokens.id, row.id));
  return { resetToken };
}

/** Step 3: sets the new password with the ticket from step 2, once. Also logs out all devices. */
export async function resetPassword(email: string, resetToken: string, newPassword: string): Promise<void> {
  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (!user) throw codeExpired();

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
  if (!row || !row.verifiedAt || !sameHash(row.tokenHash, hashToken(resetToken))) {
    throw new HttpError(410, 'This reset has expired. Please start again.', 'CODE_EXPIRED');
  }

  const passwordHash = await hashPassword(newPassword);
  await db.update(users).set({ passwordHash }).where(eq(users.id, user.id));
  await db.update(passwordResetTokens).set({ usedAt: new Date() }).where(eq(passwordResetTokens.id, row.id));
  // Force re-login everywhere after a password change.
  await db
    .update(refreshTokens)
    .set({ revokedAt: new Date() })
    .where(and(eq(refreshTokens.userId, user.id), isNull(refreshTokens.revokedAt)));
}

async function requireUserByPublicId(publicId: string): Promise<typeof users.$inferSelect> {
  const [user] = await db.select().from(users).where(eq(users.publicId, publicId)).limit(1);
  if (!user) throw unauthorized('Account not found');
  return user;
}

async function recentVerificationRows(userId: number) {
  return db
    .select()
    .from(emailVerificationCodes)
    .where(
      and(eq(emailVerificationCodes.userId, userId), gt(emailVerificationCodes.createdAt, new Date(Date.now() - HOUR_MS))),
    )
    .orderBy(desc(emailVerificationCodes.createdAt));
}

/**
 * Creates a 4-digit email verification code and returns it with the address, so the caller can
 * email it. Null when the email is already verified.
 */
export async function sendEmailVerification(
  publicId: string,
): Promise<{ code: string; email: string; name: string } | null> {
  const user = await requireUserByPublicId(publicId);
  if (user.emailVerifiedAt) return null; // Already verified; nothing to send.

  const limits = codeLimits(await recentVerificationRows(user.id));
  if (limits?.lockedMinutes) throw codeLocked(limits.lockedMinutes);
  if (limits?.waitMinutes) throw tooSoon(limits.waitMinutes);

  const code = newCode();
  // Invalidate earlier unused codes, then store only the hash of the new one.
  await db
    .update(emailVerificationCodes)
    .set({ usedAt: new Date() })
    .where(and(eq(emailVerificationCodes.userId, user.id), isNull(emailVerificationCodes.usedAt)));
  await db.insert(emailVerificationCodes).values({
    userId: user.id,
    codeHash: hashToken(code),
    expiresAt: new Date(Date.now() + VERIFICATION_CODE_TTL_MINUTES * 60000),
  });
  return { code, email: user.email, name: user.fullName };
}

/** Confirms the 4-digit code and marks the email verified. */
export async function verifyEmail(publicId: string, code: string): Promise<void> {
  const user = await requireUserByPublicId(publicId);
  if (user.emailVerifiedAt) return; // Idempotent: already verified.

  const recent = await recentVerificationRows(user.id);
  const locked = lockedMinutes(recent);
  if (locked) throw codeLocked(locked);

  const row = recent.find((r) => !r.usedAt && r.expiresAt > new Date());
  if (!row) throw codeExpired();

  if (!sameHash(row.codeHash, hashToken(code))) {
    const attempts = row.attempts + 1;
    if (attempts >= MAX_CODE_ATTEMPTS) {
      await db
        .update(emailVerificationCodes)
        .set({ attempts, usedAt: new Date() })
        .where(eq(emailVerificationCodes.id, row.id));
      throw codeLocked(CODE_LOCK_MINUTES);
    }
    await db.update(emailVerificationCodes).set({ attempts }).where(eq(emailVerificationCodes.id, row.id));
    throw incorrectCode(MAX_CODE_ATTEMPTS - attempts);
  }

  await db.update(emailVerificationCodes).set({ usedAt: new Date() }).where(eq(emailVerificationCodes.id, row.id));
  await db.update(users).set({ emailVerifiedAt: new Date() }).where(eq(users.id, user.id));
}
