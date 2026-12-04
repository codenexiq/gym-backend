import { sql } from 'drizzle-orm';
import {
  check,
  datetime,
  foreignKey,
  index,
  mysqlEnum,
  mysqlTable,
  smallint,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/mysql-core';
import { classTypes } from '../class-types/index.js';
import { createdAt, foreignId, primaryId, publicId, updatedAt } from '../shared/index.js';
import { trainers } from '../trainers/index.js';

export const classSessionStatuses = ['scheduled', 'cancelled', 'completed'] as const;

// A scheduled occurrence of a class, e.g. "Yoga, Monday 7:00".
export const classSessions = mysqlTable(
  'class_sessions',
  {
    id: primaryId(),
    publicId: publicId(),
    classTypeId: foreignId('class_type_id').notNull(),
    trainerId: foreignId('trainer_id'),
    startsAt: datetime('starts_at', { mode: 'date' }).notNull(),
    endsAt: datetime('ends_at', { mode: 'date' }).notNull(),
    capacity: smallint('capacity', { unsigned: true }).notNull(),
    location: varchar('location', { length: 100 }),
    status: mysqlEnum('status', classSessionStatuses).notNull().default('scheduled'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    foreignKey({
      name: 'fk_class_sessions_class_type_id',
      columns: [t.classTypeId],
      foreignColumns: [classTypes.id],
    })
      .onDelete('restrict')
      .onUpdate('cascade'),
    // If a trainer is removed, the session stays and just loses its trainer.
    foreignKey({
      name: 'fk_class_sessions_trainer_id',
      columns: [t.trainerId],
      foreignColumns: [trainers.id],
    })
      .onDelete('set null')
      .onUpdate('cascade'),
    uniqueIndex('uq_class_sessions_public_id').on(t.publicId),
    index('idx_class_sessions_status_starts').on(t.status, t.startsAt),
    index('idx_class_sessions_type_starts').on(t.classTypeId, t.startsAt),
    index('idx_class_sessions_trainer_starts').on(t.trainerId, t.startsAt),
    check('chk_class_sessions_times', sql`${t.endsAt} > ${t.startsAt}`),
    check('chk_class_sessions_capacity', sql`${t.capacity} > 0`),
  ],
);
