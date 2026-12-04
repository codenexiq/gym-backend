import { char, datetime, foreignKey, index, mysqlTable, smallint } from 'drizzle-orm/mysql-core';
import { createdAt, foreignId, primaryId } from '../shared/index.js';
import { users } from '../users/index.js';

// 4-digit codes for the "Check your inbox" screen. Only the hash is stored.
export const emailVerificationCodes = mysqlTable(
  'email_verification_codes',
  {
    id: primaryId(),
    userId: foreignId('user_id').notNull(),
    codeHash: char('code_hash', { length: 64 }).notNull(),
    attempts: smallint('attempts', { unsigned: true }).notNull().default(0),
    expiresAt: datetime('expires_at', { mode: 'date' }).notNull(),
    usedAt: datetime('used_at', { mode: 'date' }),
    createdAt: createdAt(),
  },
  (t) => [
    foreignKey({
      name: 'fk_email_verification_codes_user_id',
      columns: [t.userId],
      foreignColumns: [users.id],
    })
      .onDelete('cascade')
      .onUpdate('cascade'),
    index('idx_email_verification_codes_user_id').on(t.userId),
    index('idx_email_verification_codes_expires_at').on(t.expiresAt),
  ],
);
