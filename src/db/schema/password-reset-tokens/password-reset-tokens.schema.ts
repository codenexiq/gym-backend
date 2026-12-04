import { char, datetime, foreignKey, index, mysqlTable, uniqueIndex } from 'drizzle-orm/mysql-core';
import { createdAt, foreignId, primaryId } from '../shared/index.js';
import { users } from '../users/index.js';

// Only a SHA-256 hash of the reset token is stored, never the token itself.
export const passwordResetTokens = mysqlTable(
  'password_reset_tokens',
  {
    id: primaryId(),
    userId: foreignId('user_id').notNull(),
    tokenHash: char('token_hash', { length: 64 }).notNull(),
    expiresAt: datetime('expires_at', { mode: 'date' }).notNull(),
    usedAt: datetime('used_at', { mode: 'date' }),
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
    uniqueIndex('uq_password_reset_tokens_token_hash').on(t.tokenHash),
    index('idx_password_reset_tokens_user_id').on(t.userId),
    index('idx_password_reset_tokens_expires_at').on(t.expiresAt),
  ],
);
