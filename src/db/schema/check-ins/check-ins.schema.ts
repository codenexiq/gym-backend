import { sql } from 'drizzle-orm';
import {
  check,
  datetime,
  foreignKey,
  index,
  mysqlEnum,
  mysqlTable,
} from 'drizzle-orm/mysql-core';
import { createdAt, foreignId, primaryId } from '../shared/index.js';
import { users } from '../users/index.js';

export const checkInMethods = ['qr_code', 'manual'] as const;

// Gym attendance: one row per visit.
export const checkIns = mysqlTable(
  'check_ins',
  {
    id: primaryId(),
    userId: foreignId('user_id').notNull(),
    checkedInAt: datetime('checked_in_at', { mode: 'date' }).notNull(),
    checkedOutAt: datetime('checked_out_at', { mode: 'date' }),
    method: mysqlEnum('method', checkInMethods).notNull().default('qr_code'),
    createdAt: createdAt(),
  },
  (t) => [
    foreignKey({ name: 'fk_check_ins_user_id', columns: [t.userId], foreignColumns: [users.id] })
      .onDelete('cascade')
      .onUpdate('cascade'),
    index('idx_check_ins_user_checked_in').on(t.userId, t.checkedInAt),
    index('idx_check_ins_checked_in_at').on(t.checkedInAt),
    check(
      'chk_check_ins_times',
      sql`${t.checkedOutAt} IS NULL OR ${t.checkedOutAt} >= ${t.checkedInAt}`,
    ),
  ],
);
