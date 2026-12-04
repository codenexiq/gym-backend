import {
  boolean,
  foreignKey,
  index,
  mysqlEnum,
  mysqlTable,
  smallint,
  text,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/mysql-core';
import {
  createdAt,
  deletedAt,
  fitnessLevels,
  foreignId,
  primaryId,
  publicId,
  updatedAt,
} from '../shared/index.js';
import { users } from '../users/index.js';

// The groups on the Workouts screen.
export const workoutCategories = ['strength', 'hiit', 'cardio', 'mobility', 'yoga'] as const;

// A routine: a public template (owner NULL) or a plan for one member.
export const workoutPlans = mysqlTable(
  'workout_plans',
  {
    id: primaryId(),
    publicId: publicId(),
    name: varchar('name', { length: 120 }).notNull(),
    description: text('description'),
    level: mysqlEnum('level', fitnessLevels).notNull().default('beginner'),
    category: mysqlEnum('category', workoutCategories).notNull().default('strength'),
    estimatedMinutes: smallint('estimated_minutes', { unsigned: true }),
    estimatedCalories: smallint('estimated_calories', { unsigned: true }),
    imageUrl: varchar('image_url', { length: 500 }),
    // The member this plan belongs to; NULL for gym-wide templates.
    ownerUserId: foreignId('owner_user_id'),
    // The trainer or admin who wrote it.
    createdByUserId: foreignId('created_by_user_id'),
    isPublic: boolean('is_public').notNull().default(false),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    deletedAt: deletedAt(),
  },
  (t) => [
    foreignKey({
      name: 'fk_workout_plans_owner_user_id',
      columns: [t.ownerUserId],
      foreignColumns: [users.id],
    })
      .onDelete('cascade')
      .onUpdate('cascade'),
    foreignKey({
      name: 'fk_workout_plans_created_by_user_id',
      columns: [t.createdByUserId],
      foreignColumns: [users.id],
    })
      .onDelete('set null')
      .onUpdate('cascade'),
    uniqueIndex('uq_workout_plans_public_id').on(t.publicId),
    index('idx_workout_plans_owner_user_id').on(t.ownerUserId),
    index('idx_workout_plans_created_by_user_id').on(t.createdByUserId),
    index('idx_workout_plans_public_level').on(t.isPublic, t.level),
    index('idx_workout_plans_category_level').on(t.category, t.level),
  ],
);
