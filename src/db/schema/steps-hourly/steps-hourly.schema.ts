import { sql } from 'drizzle-orm';
import {
  check,
  date,
  foreignKey,
  int,
  mysqlTable,
  tinyint,
  uniqueIndex,
} from 'drizzle-orm/mysql-core';
import { foreignId, primaryId } from '../shared/index.js';
import { users } from '../users/index.js';

// Steps per hour of the day: the "Hourly activity" chart on the Steps screen.
export const stepsHourly = mysqlTable(
  'steps_hourly',
  {
    id: primaryId(),
    userId: foreignId('user_id').notNull(),
    activityDate: date('activity_date', { mode: 'string' }).notNull(),
    // Local hour, 0-23.
    hour: tinyint('hour', { unsigned: true }).notNull(),
    steps: int('steps', { unsigned: true }).notNull().default(0),
  },
  (t) => [
    foreignKey({ name: 'fk_steps_hourly_user_id', columns: [t.userId], foreignColumns: [users.id] })
      .onDelete('cascade')
      .onUpdate('cascade'),
    uniqueIndex('uq_steps_hourly_user_date_hour').on(t.userId, t.activityDate, t.hour),
    check('chk_steps_hourly_hour', sql`${t.hour} <= 23`),
  ],
);
