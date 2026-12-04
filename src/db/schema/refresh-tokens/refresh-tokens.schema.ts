import {
  char,
  datetime,
  foreignKey,
  index,
  mysqlTable,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/mysql-core';
import { createdAt, foreignId, primaryId } from '../shared/index.js';
import { users } from '../users/index.js';

// One row per logged-in device. Only a SHA-256 hash of the token is stored.
export const refreshTokens = mysqlTable(
  'refresh_tokens',
  {
    id: primaryId(),
    userId: foreignId('user_id').notNull(),
    tokenHash: char('token_hash', { length: 64 }).notNull(),
    deviceName: varchar('device_name', { length: 100 }),
    ipAddress: varchar('ip_address', { length: 45 }),
    userAgent: varchar('user_agent', { length: 255 }),
    expiresAt: datetime('expires_at', { mode: 'date' }).notNull(),
    revokedAt: datetime('revoked_at', { mode: 'date' }),
    createdAt: createdAt(),
  },
  (t) => [
    foreignKey({ name: 'fk_refresh_tokens_user_id', columns: [t.userId], foreignColumns: [users.id] })
      .onDelete('cascade')
      .onUpdate('cascade'),
    uniqueIndex('uq_refresh_tokens_token_hash').on(t.tokenHash),
    index('idx_refresh_tokens_user_id').on(t.userId),
    index('idx_refresh_tokens_expires_at').on(t.expiresAt),
  ],
);
