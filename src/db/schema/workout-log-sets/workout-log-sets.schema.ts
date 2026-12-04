import { sql } from 'drizzle-orm';
import {
  check,
  decimal,
  foreignKey,
  index,
  int,
  mysqlTable,
  smallint,
  tinyint,
  uniqueIndex,
} from 'drizzle-orm/mysql-core';
import { exercises } from '../exercises/index.js';
import { createdAt, foreignId, primaryId } from '../shared/index.js';
import { workoutLogs } from '../workout-logs/index.js';

// Each set performed in a logged workout (used for progress charts and personal records).
export const workoutLogSets = mysqlTable(
  'workout_log_sets',
  {
    id: primaryId(),
    workoutLogId: foreignId('workout_log_id').notNull(),
    exerciseId: foreignId('exercise_id').notNull(),
    setNumber: tinyint('set_number', { unsigned: true }).notNull(),
    reps: smallint('reps', { unsigned: true }),
    weightKg: decimal('weight_kg', { precision: 6, scale: 2 }),
    durationSeconds: int('duration_seconds', { unsigned: true }),
    distanceMeters: int('distance_meters', { unsigned: true }),
    createdAt: createdAt(),
  },
  (t) => [
    foreignKey({
      name: 'fk_workout_log_sets_workout_log_id',
      columns: [t.workoutLogId],
      foreignColumns: [workoutLogs.id],
    })
      .onDelete('cascade')
      .onUpdate('cascade'),
    foreignKey({
      name: 'fk_workout_log_sets_exercise_id',
      columns: [t.exerciseId],
      foreignColumns: [exercises.id],
    })
      .onDelete('restrict')
      .onUpdate('cascade'),
    uniqueIndex('uq_workout_log_sets_log_exercise_set').on(
      t.workoutLogId,
      t.exerciseId,
      t.setNumber,
    ),
    index('idx_workout_log_sets_exercise_id').on(t.exerciseId),
    check('chk_workout_log_sets_weight', sql`${t.weightKg} IS NULL OR ${t.weightKg} >= 0`),
  ],
);
