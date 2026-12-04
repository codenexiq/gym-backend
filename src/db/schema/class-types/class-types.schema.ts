import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  mysqlEnum,
  mysqlTable,
  smallint,
  text,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/mysql-core';
import { createdAt, difficultyLevels, primaryId, updatedAt } from '../shared/index.js';

// Class catalog, e.g. "Yoga", "HIIT", "Spinning".
export const classTypes = mysqlTable(
  'class_types',
  {
    id: primaryId(),
    name: varchar('name', { length: 100 }).notNull(),
    slug: varchar('slug', { length: 120 }).notNull(),
    description: text('description'),
    difficulty: mysqlEnum('difficulty', difficultyLevels).notNull().default('all_levels'),
    durationMinutes: smallint('duration_minutes', { unsigned: true }).notNull(),
    imageUrl: varchar('image_url', { length: 500 }),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex('uq_class_types_slug').on(t.slug),
    index('idx_class_types_is_active').on(t.isActive),
    check('chk_class_types_duration', sql`${t.durationMinutes} > 0`),
  ],
);
