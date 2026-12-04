import { sql } from 'drizzle-orm';
import {
  check,
  date,
  foreignKey,
  int,
  mysqlTable,
  smallint,
  tinyint,
  uniqueIndex,
} from 'drizzle-orm/mysql-core';
import { createdAt, foreignId, primaryId, updatedAt } from '../shared/index.js';
import { users } from '../users/index.js';

// One row per member per day: the numbers shown on the Home and Daily activity screens.
export const dailyActivity = mysqlTable(
  'daily_activity',
  {
    id: primaryId(),
    userId: foreignId('user_id').notNull(),
    // The member's own calendar day (client-provided), not a UTC day.
    activityDate: date('activity_date', { mode: 'string' }).notNull(),
    steps: int('steps', { unsigned: true }).notNull().default(0),
    caloriesBurned: int('calories_burned', { unsigned: true }).notNull().default(0),
    activeMinutes: smallint('active_minutes', { unsigned: true }).notNull().default(0),
    waterMl: int('water_ml', { unsigned: true }).notNull().default(0),
    sleepMinutes: smallint('sleep_minutes', { unsigned: true }).notNull().default(0),
    avgHeartRate: tinyint('avg_heart_rate', { unsigned: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    foreignKey({ name: 'fk_daily_activity_user_id', columns: [t.userId], foreignColumns: [users.id] })
      .onDelete('cascade')
      .onUpdate('cascade'),
    // One row per member per day; also serves "this member, this date range" lookups.
    uniqueIndex('uq_daily_activity_user_date').on(t.userId, t.activityDate),
    check('chk_daily_activity_active_minutes', sql`${t.activeMinutes} <= 1440`),
    check('chk_daily_activity_sleep_minutes', sql`${t.sleepMinutes} <= 1440`),
    check(
      'chk_daily_activity_heart_rate',
      sql`${t.avgHeartRate} IS NULL OR ${t.avgHeartRate} BETWEEN 30 AND 250`,
    ),
  ],
);
