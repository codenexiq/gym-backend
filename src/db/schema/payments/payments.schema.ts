import { sql } from 'drizzle-orm';
import {
  char,
  check,
  datetime,
  decimal,
  foreignKey,
  index,
  mysqlEnum,
  mysqlTable,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/mysql-core';
import { memberships } from '../memberships/index.js';
import { createdAt, foreignId, primaryId, publicId, updatedAt } from '../shared/index.js';
import { users } from '../users/index.js';

export const paymentMethods = ['cash', 'card', 'bank_transfer', 'online'] as const;
export const paymentStatuses = ['pending', 'completed', 'failed', 'refunded'] as const;

export const payments = mysqlTable(
  'payments',
  {
    id: primaryId(),
    publicId: publicId(),
    userId: foreignId('user_id').notNull(),
    membershipId: foreignId('membership_id'),
    amount: decimal('amount', { precision: 10, scale: 2 }).notNull(),
    currency: char('currency', { length: 3 }).notNull().default('PKR'),
    method: mysqlEnum('method', paymentMethods).notNull(),
    status: mysqlEnum('status', paymentStatuses).notNull().default('pending'),
    // Gateway name and its transaction id, for online payments.
    provider: varchar('provider', { length: 50 }),
    providerReference: varchar('provider_reference', { length: 191 }),
    paidAt: datetime('paid_at', { mode: 'date' }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    // RESTRICT: payment records must never disappear with a user.
    foreignKey({ name: 'fk_payments_user_id', columns: [t.userId], foreignColumns: [users.id] })
      .onDelete('restrict')
      .onUpdate('cascade'),
    foreignKey({
      name: 'fk_payments_membership_id',
      columns: [t.membershipId],
      foreignColumns: [memberships.id],
    })
      .onDelete('set null')
      .onUpdate('cascade'),
    uniqueIndex('uq_payments_public_id').on(t.publicId),
    // Stops the same gateway transaction being recorded twice (NULLs are allowed many times).
    uniqueIndex('uq_payments_provider_reference').on(t.provider, t.providerReference),
    index('idx_payments_user_created').on(t.userId, t.createdAt),
    index('idx_payments_membership_id').on(t.membershipId),
    index('idx_payments_status_created').on(t.status, t.createdAt),
    check('chk_payments_amount', sql`${t.amount} > 0`),
  ],
);
