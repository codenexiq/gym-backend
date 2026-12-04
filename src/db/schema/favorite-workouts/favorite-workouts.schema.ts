import { foreignKey, index, mysqlTable, uniqueIndex } from 'drizzle-orm/mysql-core';
import { createdAt, foreignId, primaryId } from '../shared/index.js';
import { users } from '../users/index.js';
import { workoutPlans } from '../workout-plans/index.js';

// The heart button on workout cards: which plans a member has saved.
export const favoriteWorkouts = mysqlTable(
  'favorite_workouts',
  {
    id: primaryId(),
    userId: foreignId('user_id').notNull(),
    workoutPlanId: foreignId('workout_plan_id').notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    foreignKey({ name: 'fk_favorite_workouts_user_id', columns: [t.userId], foreignColumns: [users.id] })
      .onDelete('cascade')
      .onUpdate('cascade'),
    foreignKey({
      name: 'fk_favorite_workouts_workout_plan_id',
      columns: [t.workoutPlanId],
      foreignColumns: [workoutPlans.id],
    })
      .onDelete('cascade')
      .onUpdate('cascade'),
    // A member can save a plan only once; also serves "this member's favorites".
    uniqueIndex('uq_favorite_workouts_user_plan').on(t.userId, t.workoutPlanId),
    index('idx_favorite_workouts_workout_plan_id').on(t.workoutPlanId),
  ],
);
