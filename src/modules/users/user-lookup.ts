import { eq } from 'drizzle-orm';
import { db } from '../../db/client/index.js';
import { memberProfiles, users } from '../../db/schema/index.js';
import { unauthorized } from '../../lib/http-error/index.js';

/** Resolves the public id from the access token to the numeric id used by foreign keys. */
export async function requireUserId(publicId: string): Promise<number> {
  const [row] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.publicId, publicId))
    .limit(1);
  if (!row) throw unauthorized('Account not found');
  return row.id;
}

export type Goals = {
  dailyStepGoal: number;
  dailyCalorieGoal: number;
  weeklyWorkoutGoal: number;
  dailyIntakeGoal: number;
  proteinGoalG: number;
  carbsGoalG: number;
  fatGoalG: number;
  dailyWaterGoalMl: number;
};

// Same values as the column defaults, for members without a profile row yet.
export const defaultGoals: Goals = {
  dailyStepGoal: 10000,
  dailyCalorieGoal: 2200,
  weeklyWorkoutGoal: 6,
  dailyIntakeGoal: 2600,
  proteinGoalG: 150,
  carbsGoalG: 260,
  fatGoalG: 70,
  dailyWaterGoalMl: 2500,
};

/** The member's targets, or the defaults if they have no profile row yet. */
export async function getGoals(userId: number): Promise<Goals> {
  const [row] = await db
    .select({
      dailyStepGoal: memberProfiles.dailyStepGoal,
      dailyCalorieGoal: memberProfiles.dailyCalorieGoal,
      weeklyWorkoutGoal: memberProfiles.weeklyWorkoutGoal,
      dailyIntakeGoal: memberProfiles.dailyIntakeGoal,
      proteinGoalG: memberProfiles.proteinGoalG,
      carbsGoalG: memberProfiles.carbsGoalG,
      fatGoalG: memberProfiles.fatGoalG,
      dailyWaterGoalMl: memberProfiles.dailyWaterGoalMl,
    })
    .from(memberProfiles)
    .where(eq(memberProfiles.userId, userId))
    .limit(1);
  return row ?? defaultGoals;
}
