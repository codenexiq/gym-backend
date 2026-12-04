import { sql } from 'drizzle-orm';
import {
  boolean,
  char,
  check,
  decimal,
  index,
  int,
  mysqlTable,
  smallint,
  text,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/mysql-core';
import { createdAt, primaryId, updatedAt } from '../shared/index.js';

// Plans the gym sells, e.g. "Monthly", "Quarterly", "10-class pass".
export const membershipPlans = mysqlTable(
  'membership_plans',
  {
    id: primaryId(),
    name: varchar('name', { length: 100 }).notNull(),
    slug: varchar('slug', { length: 120 }).notNull(),
    description: text('description'),
    price: decimal('price', { precision: 10, scale: 2 }).notNull(),
    currency: char('currency', { length: 3 }).notNull().default('PKR'),
    durationDays: smallint('duration_days', { unsigned: true }).notNull(),
    // NULL means unlimited classes.
    classCredits: int('class_credits', { unsigned: true }),
    isActive: boolean('is_active').notNull().default(true),
    sortOrder: smallint('sort_order', { unsigned: true }).notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex('uq_membership_plans_slug').on(t.slug),
    index('idx_membership_plans_active_sort').on(t.isActive, t.sortOrder),
    check('chk_membership_plans_price', sql`${t.price} >= 0`),
    check('chk_membership_plans_duration', sql`${t.durationDays} > 0`),
  ],
);
