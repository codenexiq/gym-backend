import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  date,
  datetime,
  foreignKey,
  index,
  int,
  mysqlEnum,
  mysqlTable,
  uniqueIndex,
} from 'drizzle-orm/mysql-core';
import { membershipPlans } from '../membership-plans/index.js';
import { createdAt, foreignId, primaryId, publicId, updatedAt } from '../shared/index.js';
import { users } from '../users/index.js';

export const membershipStatuses = ['pending', 'active', 'frozen', 'expired', 'cancelled'] as const;

// A member's subscription to a plan for a date range.
export const memberships = mysqlTable(
  'memberships',
  {
    id: primaryId(),
    publicId: publicId(),
    userId: foreignId('user_id').notNull(),
    planId: foreignId('plan_id').notNull(),
    status: mysqlEnum('status', membershipStatuses).notNull().default('pending'),
    startsOn: date('starts_on', { mode: 'string' }).notNull(),
    endsOn: date('ends_on', { mode: 'string' }).notNull(),
    // Copied from the plan at purchase time; NULL means unlimited.
    classCreditsRemaining: int('class_credits_remaining', { unsigned: true }),
    autoRenew: boolean('auto_renew').notNull().default(false),
    cancelledAt: datetime('cancelled_at', { mode: 'date' }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    // RESTRICT: memberships are billing history, so a user or plan with memberships cannot be hard-deleted.
    foreignKey({ name: 'fk_memberships_user_id', columns: [t.userId], foreignColumns: [users.id] })
      .onDelete('restrict')
      .onUpdate('cascade'),
    foreignKey({
      name: 'fk_memberships_plan_id',
      columns: [t.planId],
      foreignColumns: [membershipPlans.id],
    })
      .onDelete('restrict')
      .onUpdate('cascade'),
    uniqueIndex('uq_memberships_public_id').on(t.publicId),
    index('idx_memberships_user_status').on(t.userId, t.status),
    index('idx_memberships_plan_id').on(t.planId),
    index('idx_memberships_status_ends_on').on(t.status, t.endsOn),
    check('chk_memberships_dates', sql`${t.endsOn} >= ${t.startsOn}`),
  ],
);
