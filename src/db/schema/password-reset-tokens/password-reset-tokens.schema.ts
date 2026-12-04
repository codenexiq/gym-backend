import { char, datetime, foreignKey, index, mysqlTable, smallint } from 'drizzle-orm/mysql-core';
import { createdAt, foreignId, primaryId } from '../shared/index.js';
import { users } from '../users/index.js';

// Only a SHA-256 hash of the reset code is stored, never the code itself. Codes are 4 digits, so
// the same hash can belong to several members: a code is always looked up together with its user.
export const passwordResetTokens = mysqlTable(
  'password_reset_tokens',
  {
    id: primaryId(),
    userId: foreignId('user_id').notNull(),
    tokenHash: char('token_hash', { length: 64 }).notNull(),
    expiresAt: datetime('expires_at', { mode: 'date' }).notNull(),
    usedAt: datetime('used_at', { mode: 'date' }),
    // Set once the emailed code is confirmed: the row then holds the hash of a one-time reset
    // ticket (not the code), which only the "new password" step accepts.
    verifiedAt: datetime('verified_at', { mode: 'date' }),
    // Wrong guesses so far; the code stops working after a few.
    attempts: smallint('attempts', { unsigned: true }).notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [
    foreignKey({
      name: 'fk_password_reset_tokens_user_id',
      columns: [t.userId],
      foreignColumns: [users.id],
    })
      .onDelete('cascade')
      .onUpdate('cascade'),
    index('idx_password_reset_tokens_user_id').on(t.userId),
    index('idx_password_reset_tokens_expires_at').on(t.expiresAt),
  ],
);
