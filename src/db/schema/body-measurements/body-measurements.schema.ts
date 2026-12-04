import { sql } from 'drizzle-orm';
import {
  check,
  date,
  decimal,
  foreignKey,
  mysqlTable,
  uniqueIndex,
} from 'drizzle-orm/mysql-core';
import { createdAt, foreignId, primaryId } from '../shared/index.js';
import { users } from '../users/index.js';

// Body progress over time (weight, body fat, sizes).
export const bodyMeasurements = mysqlTable(
  'body_measurements',
  {
    id: primaryId(),
    userId: foreignId('user_id').notNull(),
    measuredOn: date('measured_on', { mode: 'string' }).notNull(),
    weightKg: decimal('weight_kg', { precision: 5, scale: 2 }),
    bodyFatPercent: decimal('body_fat_percent', { precision: 4, scale: 1 }),
    chestCm: decimal('chest_cm', { precision: 5, scale: 1 }),
    waistCm: decimal('waist_cm', { precision: 5, scale: 1 }),
    hipsCm: decimal('hips_cm', { precision: 5, scale: 1 }),
    armCm: decimal('arm_cm', { precision: 5, scale: 1 }),
    thighCm: decimal('thigh_cm', { precision: 5, scale: 1 }),
    createdAt: createdAt(),
  },
  (t) => [
    foreignKey({
      name: 'fk_body_measurements_user_id',
      columns: [t.userId],
      foreignColumns: [users.id],
    })
      .onDelete('cascade')
      .onUpdate('cascade'),
    // One entry per member per day; also serves lookups by user and date range.
    uniqueIndex('uq_body_measurements_user_measured_on').on(t.userId, t.measuredOn),
    check(
      'chk_body_measurements_body_fat',
      sql`${t.bodyFatPercent} IS NULL OR ${t.bodyFatPercent} BETWEEN 0 AND 100`,
    ),
  ],
);
