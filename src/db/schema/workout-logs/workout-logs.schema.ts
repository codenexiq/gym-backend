import { sql } from 'drizzle-orm';
import {
  check,
  datetime,
  foreignKey,
  index,
  mysqlTable,
  text,
  tinyint,
  uniqueIndex,
} from 'drizzle-orm/mysql-core';
import { createdAt, foreignId, primaryId, publicId, updatedAt } from '../shared/index.js';
import { users } from '../users/index.js';
import { workoutPlans } from '../workout-plans/index.js';

// A workout a member actually did.
export const workoutLogs = mysqlTable(
  'workout_logs',
  {
    id: primaryId(),
    publicId: publicId(),
    userId: foreignId('user_id').notNull(),
    workoutPlanId: foreignId('workout_plan_id'),
    startedAt: datetime('started_at', { mode: 'date' }).notNull(),
    endedAt: datetime('ended_at', { mode: 'date' }),
    // "How did it feel?" on the Workout complete screen, 1-5.
    rating: tinyint('rating', { unsigned: true }),
    notes: text('notes'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    foreignKey({ name: 'fk_workout_logs_user_id', columns: [t.userId], foreignColumns: [users.id] })
      .onDelete('cascade')
      .onUpdate('cascade'),
    // Deleting a plan keeps the member's history.
    foreignKey({
      name: 'fk_workout_logs_workout_plan_id',
      columns: [t.workoutPlanId],
      foreignColumns: [workoutPlans.id],
    })
      .onDelete('set null')
      .onUpdate('cascade'),
    uniqueIndex('uq_workout_logs_public_id').on(t.publicId),
    index('idx_workout_logs_user_started').on(t.userId, t.startedAt),
    index('idx_workout_logs_workout_plan_id').on(t.workoutPlanId),
    check('chk_workout_logs_times', sql`${t.endedAt} IS NULL OR ${t.endedAt} >= ${t.startedAt}`),
    check('chk_workout_logs_rating', sql`${t.rating} IS NULL OR ${t.rating} BETWEEN 1 AND 5`),
  ],
);
