import { sql } from 'drizzle-orm';
import {
  check,
  date,
  decimal,
  foreignKey,
  index,
  mysqlEnum,
  mysqlTable,
  smallint,
  varchar,
} from 'drizzle-orm/mysql-core';
import { createdAt, foreignId, primaryId, updatedAt } from '../shared/index.js';
import { users } from '../users/index.js';

export const mealTypes = ['breakfast', 'lunch', 'dinner', 'snack'] as const;

// One row per thing eaten: the list and macro totals on the Calories screen.
export const mealLogs = mysqlTable(
  'meal_logs',
  {
    id: primaryId(),
    userId: foreignId('user_id').notNull(),
    // The member's own calendar day (client-provided).
    mealDate: date('meal_date', { mode: 'string' }).notNull(),
    mealType: mysqlEnum('meal_type', mealTypes).notNull(),
    name: varchar('name', { length: 150 }).notNull(),
    calories: smallint('calories', { unsigned: true }).notNull(),
    proteinG: decimal('protein_g', { precision: 6, scale: 1 }).notNull().default('0'),
    carbsG: decimal('carbs_g', { precision: 6, scale: 1 }).notNull().default('0'),
    fatG: decimal('fat_g', { precision: 6, scale: 1 }).notNull().default('0'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    foreignKey({ name: 'fk_meal_logs_user_id', columns: [t.userId], foreignColumns: [users.id] })
      .onDelete('cascade')
      .onUpdate('cascade'),
    // "This member, this day" is the only way meals are read.
    index('idx_meal_logs_user_date').on(t.userId, t.mealDate),
    check('chk_meal_logs_calories', sql`${t.calories} <= 10000`),
  ],
);
