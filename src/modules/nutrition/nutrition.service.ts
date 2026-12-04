import { and, asc, eq } from 'drizzle-orm';
import { db } from '../../db/client/index.js';
import { dailyActivity, mealLogs } from '../../db/schema/index.js';
import { getGoals, requireUserId } from '../users/user-lookup.js';
import type { AddMealInput } from './nutrition.schemas.js';

type Macro = { value: number; goal: number };

export type NutritionDaily = {
  date: string;
  caloriesEaten: number;
  calorieGoal: number;
  /** Goal minus eaten, never below zero. */
  caloriesLeft: number;
  caloriesBurned: number;
  macros: { protein: Macro; carbs: Macro; fat: Macro };
  meals: {
    id: number;
    mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
    name: string;
    calories: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
  }[];
};

const round1 = (value: number) => Math.round(value * 10) / 10;

export async function getDaily(publicId: string, date: string): Promise<NutritionDaily> {
  const userId = await requireUserId(publicId);
  const goals = await getGoals(userId);

  const rows = await db
    .select()
    .from(mealLogs)
    .where(and(eq(mealLogs.userId, userId), eq(mealLogs.mealDate, date)))
    .orderBy(asc(mealLogs.id));

  const [activity] = await db
    .select({ caloriesBurned: dailyActivity.caloriesBurned })
    .from(dailyActivity)
    .where(and(eq(dailyActivity.userId, userId), eq(dailyActivity.activityDate, date)))
    .limit(1);

  const meals = rows.map((row) => ({
    id: row.id,
    mealType: row.mealType,
    name: row.name,
    calories: row.calories,
    proteinG: Number(row.proteinG),
    carbsG: Number(row.carbsG),
    fatG: Number(row.fatG),
  }));
  const sum = (pick: (m: (typeof meals)[number]) => number) =>
    meals.reduce((total, meal) => total + pick(meal), 0);
  const caloriesEaten = sum((m) => m.calories);

  return {
    date,
    caloriesEaten,
    calorieGoal: goals.dailyIntakeGoal,
    caloriesLeft: Math.max(0, goals.dailyIntakeGoal - caloriesEaten),
    caloriesBurned: activity?.caloriesBurned ?? 0,
    macros: {
      protein: { value: round1(sum((m) => m.proteinG)), goal: goals.proteinGoalG },
      carbs: { value: round1(sum((m) => m.carbsG)), goal: goals.carbsGoalG },
      fat: { value: round1(sum((m) => m.fatG)), goal: goals.fatGoalG },
    },
    meals,
  };
}

export async function addMeal(publicId: string, input: AddMealInput): Promise<NutritionDaily> {
  const userId = await requireUserId(publicId);
  await db.insert(mealLogs).values({
    userId,
    mealDate: input.date,
    mealType: input.mealType,
    name: input.name,
    calories: input.calories,
    proteinG: String(input.proteinG),
    carbsG: String(input.carbsG),
    fatG: String(input.fatG),
  });
  return getDaily(publicId, input.date);
}
