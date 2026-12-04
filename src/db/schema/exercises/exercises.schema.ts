import {
  boolean,
  index,
  mysqlEnum,
  mysqlTable,
  text,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/mysql-core';
import { createdAt, difficultyLevels, primaryId, updatedAt } from '../shared/index.js';

export const muscleGroups = [
  'chest',
  'back',
  'shoulders',
  'biceps',
  'triceps',
  'forearms',
  'core',
  'glutes',
  'quadriceps',
  'hamstrings',
  'calves',
  'full_body',
  'cardio',
] as const;

// Exercise library, e.g. "Bench Press", "Squat".
export const exercises = mysqlTable(
  'exercises',
  {
    id: primaryId(),
    name: varchar('name', { length: 120 }).notNull(),
    slug: varchar('slug', { length: 140 }).notNull(),
    description: text('description'),
    muscleGroup: mysqlEnum('muscle_group', muscleGroups).notNull(),
    equipment: varchar('equipment', { length: 100 }),
    difficulty: mysqlEnum('difficulty', difficultyLevels).notNull().default('all_levels'),
    // Other muscles worked, comma-separated, e.g. "triceps,core".
    secondaryMuscles: varchar('secondary_muscles', { length: 120 }),
    // How to do it, one step per line.
    instructions: text('instructions'),
    // One short safety or form reminder.
    tip: varchar('tip', { length: 255 }),
    imageUrl: varchar('image_url', { length: 500 }),
    videoUrl: varchar('video_url', { length: 500 }),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex('uq_exercises_slug').on(t.slug),
    index('idx_exercises_muscle_group_active').on(t.muscleGroup, t.isActive),
    index('idx_exercises_name').on(t.name),
  ],
);
