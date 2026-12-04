import { sql } from 'drizzle-orm';
import {
  check,
  date,
  datetime,
  foreignKey,
  index,
  mysqlTable,
  smallint,
  varchar,
} from 'drizzle-orm/mysql-core';
import { createdAt, foreignId, primaryId } from '../shared/index.js';
import { users } from '../users/index.js';

// One row per drink: the "Today's log" list on the Hydration screen.
// The day's total also lives on daily_activity.water_ml; both are updated together.
export const waterLogs = mysqlTable(
  'water_logs',
  {
    id: primaryId(),
    userId: foreignId('user_id').notNull(),
    // The member's own calendar day, so a day's drinks never depend on timezone math.
    logDate: date('log_date', { mode: 'string' }).notNull(),
    loggedAt: datetime('logged_at', { mode: 'date' }).notNull(),
    amountMl: smallint('amount_ml', { unsigned: true }).notNull(),
    drinkName: varchar('drink_name', { length: 50 }).notNull().default('Water'),
    createdAt: createdAt(),
  },
  (t) => [
    foreignKey({ name: 'fk_water_logs_user_id', columns: [t.userId], foreignColumns: [users.id] })
      .onDelete('cascade')
      .onUpdate('cascade'),
    index('idx_water_logs_user_date_time').on(t.userId, t.logDate, t.loggedAt),
    check('chk_water_logs_amount', sql`${t.amountMl} BETWEEN 1 AND 2000`),
  ],
);
