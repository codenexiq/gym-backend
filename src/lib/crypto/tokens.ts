import { createHash, randomBytes } from 'node:crypto';

/** A long random string used as a refresh token (sent to the client). */
export function generateRefreshToken(): string {
  return randomBytes(48).toString('base64url');
}

/** Only the hash is stored in the database, so a database leak cannot reveal live tokens. */
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
