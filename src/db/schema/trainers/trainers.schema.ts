import {
  boolean,
  foreignKey,
  index,
  mysqlTable,
  smallint,
  text,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/mysql-core';
import { createdAt, foreignId, primaryId, updatedAt } from '../shared/index.js';
import { users } from '../users/index.js';

// One-to-one with users: extra details for users who are trainers.
export const trainers = mysqlTable(
  'trainers',
  {
    id: primaryId(),
    userId: foreignId('user_id').notNull(),
    bio: text('bio'),
    specialization: varchar('specialization', { length: 255 }),
    yearsExperience: smallint('years_experience', { unsigned: true }).notNull().default(0),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    foreignKey({ name: 'fk_trainers_user_id', columns: [t.userId], foreignColumns: [users.id] })
      .onDelete('cascade')
      .onUpdate('cascade'),
    uniqueIndex('uq_trainers_user_id').on(t.userId),
    index('idx_trainers_is_active').on(t.isActive),
  ],
);
