import {
  datetime,
  foreignKey,
  index,
  mysqlEnum,
  mysqlTable,
  uniqueIndex,
} from 'drizzle-orm/mysql-core';
import { classSessions } from '../class-sessions/index.js';
import { createdAt, foreignId, primaryId, updatedAt } from '../shared/index.js';
import { users } from '../users/index.js';

export const classBookingStatuses = ['booked', 'cancelled', 'attended', 'no_show'] as const;

export const classBookings = mysqlTable(
  'class_bookings',
  {
    id: primaryId(),
    classSessionId: foreignId('class_session_id').notNull(),
    userId: foreignId('user_id').notNull(),
    status: mysqlEnum('status', classBookingStatuses).notNull().default('booked'),
    cancelledAt: datetime('cancelled_at', { mode: 'date' }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    foreignKey({
      name: 'fk_class_bookings_class_session_id',
      columns: [t.classSessionId],
      foreignColumns: [classSessions.id],
    })
      .onDelete('cascade')
      .onUpdate('cascade'),
    foreignKey({ name: 'fk_class_bookings_user_id', columns: [t.userId], foreignColumns: [users.id] })
      .onDelete('cascade')
      .onUpdate('cascade'),
    // A member can hold only one booking per session.
    uniqueIndex('uq_class_bookings_session_user').on(t.classSessionId, t.userId),
    index('idx_class_bookings_user_status').on(t.userId, t.status),
    index('idx_class_bookings_session_status').on(t.classSessionId, t.status),
  ],
);
