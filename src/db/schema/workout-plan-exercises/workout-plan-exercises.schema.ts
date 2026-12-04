import { sql } from 'drizzle-orm';
import {
  check,
  decimal,
  foreignKey,
  index,
  mysqlTable,
  smallint,
  tinyint,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/mysql-core';
import { exercises } from '../exercises/index.js';
import { foreignId, primaryId } from '../shared/index.js';
import { workoutPlans } from '../workout-plans/index.js';

// The ordered list of exercises inside a workout plan.
export const workoutPlanExercises = mysqlTable(
  'workout_plan_exercises',
  {
    id: primaryId(),
    workoutPlanId: foreignId('workout_plan_id').notNull(),
    exerciseId: foreignId('exercise_id').notNull(),
    // 1 = Monday ... 7 = Sunday; NULL if the plan is not split by day.
    dayOfWeek: tinyint('day_of_week', { unsigned: true }),
    position: smallint('position', { unsigned: true }).notNull(),
    sets: tinyint('sets', { unsigned: true }),
    reps: varchar('reps', { length: 20 }),
    durationSeconds: smallint('duration_seconds', { unsigned: true }),
    restSeconds: smallint('rest_seconds', { unsigned: true }),
    // The planned load; NULL for bodyweight moves.
    weightKg: decimal('weight_kg', { precision: 6, scale: 2 }),
    notes: varchar('notes', { length: 255 }),
  },
  (t) => [
    foreignKey({
      name: 'fk_workout_plan_exercises_workout_plan_id',
      columns: [t.workoutPlanId],
      foreignColumns: [workoutPlans.id],
    })
      .onDelete('cascade')
      .onUpdate('cascade'),
    foreignKey({
      name: 'fk_workout_plan_exercises_exercise_id',
      columns: [t.exerciseId],
      foreignColumns: [exercises.id],
    })
      .onDelete('restrict')
      .onUpdate('cascade'),
    uniqueIndex('uq_workout_plan_exercises_plan_day_position').on(
      t.workoutPlanId,
      t.dayOfWeek,
      t.position,
    ),
    index('idx_workout_plan_exercises_exercise_id').on(t.exerciseId),
    check(
      'chk_workout_plan_exercises_day',
      sql`${t.dayOfWeek} IS NULL OR ${t.dayOfWeek} BETWEEN 1 AND 7`,
    ),
  ],
);
