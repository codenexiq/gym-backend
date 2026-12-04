import { and, asc, eq } from 'drizzle-orm';
import { db } from '../../db/client/index.js';
import {
  bodyMeasurements,
  dailyActivity,
  memberProfiles,
  stepsHourly,
} from '../../db/schema/index.js';
import { addWater } from '../hydration/hydration.service.js';
import { getGoals, requireUserId } from '../users/user-lookup.js';
import type { QuickLogInput } from './activity.schemas.js';

export type DailyActivityResponse = {
  date: string;
  steps: number;
  stepGoal: number;
  caloriesBurned: number;
  calorieGoal: number;
  /** Share of the step goal reached, 0-100 (capped), drives the dashboard ring. */
  goalPercent: number;
  /** Share of the calorie goal reached, 0-100 (capped), drives the daily activity ring. */
  caloriesPercent: number;
  activeMinutes: number;
  waterMl: number;
  sleepMinutes: number;
  avgHeartRate: number | null;
};

const percent = (value: number, goal: number): number =>
  goal > 0 ? Math.min(100, Math.round((value / goal) * 100)) : 0;

export async function getDaily(publicId: string, date: string): Promise<DailyActivityResponse> {
  const userId = await requireUserId(publicId);
  const goals = await getGoals(userId);

  const [row] = await db
    .select()
    .from(dailyActivity)
    .where(and(eq(dailyActivity.userId, userId), eq(dailyActivity.activityDate, date)))
    .limit(1);

  const steps = row?.steps ?? 0;
  const caloriesBurned = row?.caloriesBurned ?? 0;

  return {
    date,
    steps,
    stepGoal: goals.dailyStepGoal,
    caloriesBurned,
    calorieGoal: goals.dailyCalorieGoal,
    goalPercent: percent(steps, goals.dailyStepGoal),
    caloriesPercent: percent(caloriesBurned, goals.dailyCalorieGoal),
    activeMinutes: row?.activeMinutes ?? 0,
    waterMl: row?.waterMl ?? 0,
    sleepMinutes: row?.sleepMinutes ?? 0,
    avgHeartRate: row?.avgHeartRate ?? null,
  };
}

export type StepsResponse = {
  date: string;
  steps: number;
  stepGoal: number;
  stepsToGo: number;
  goalPercent: number;
  distanceKm: number;
  caloriesBurned: number;
  activeMinutes: number;
  /** All 24 hours of the day, in order (0-23), with steps in each. */
  hourly: { hour: number; steps: number }[];
};

// Typical values, used because a step counter only reports steps.
const STRIDE_PER_HEIGHT = 0.414; // stride length = height x 0.414
const DEFAULT_HEIGHT_CM = 172;
const KCAL_PER_STEP = 0.04;
const STEPS_PER_MINUTE = 115;

export async function getSteps(publicId: string, date: string): Promise<StepsResponse> {
  const userId = await requireUserId(publicId);
  const daily = await getDaily(publicId, date);

  const [profile] = await db
    .select({ heightCm: memberProfiles.heightCm })
    .from(memberProfiles)
    .where(eq(memberProfiles.userId, userId))
    .limit(1);
  const heightCm = profile?.heightCm ? Number(profile.heightCm) : DEFAULT_HEIGHT_CM;
  const strideMeters = (heightCm * STRIDE_PER_HEIGHT) / 100;

  const rows = await db
    .select({ hour: stepsHourly.hour, steps: stepsHourly.steps })
    .from(stepsHourly)
    .where(and(eq(stepsHourly.userId, userId), eq(stepsHourly.activityDate, date)))
    .orderBy(asc(stepsHourly.hour));
  const byHour = new Map(rows.map((row) => [row.hour, row.steps]));

  return {
    date,
    steps: daily.steps,
    stepGoal: daily.stepGoal,
    stepsToGo: Math.max(0, daily.stepGoal - daily.steps),
    goalPercent: daily.goalPercent,
    distanceKm: Math.round(((daily.steps * strideMeters) / 1000) * 10) / 10,
    caloriesBurned: Math.round(daily.steps * KCAL_PER_STEP),
    activeMinutes: Math.round(daily.steps / STEPS_PER_MINUTE),
    hourly: Array.from({ length: 24 }, (_, hour) => ({ hour, steps: byHour.get(hour) ?? 0 })),
  };
}

/** Saves one quick log entry and returns that day's updated numbers. */
export async function quickLog(publicId: string, input: QuickLogInput): Promise<DailyActivityResponse> {
  const userId = await requireUserId(publicId);

  switch (input.type) {
    case 'water':
      // Same path as the Hydration screen, so the drink also shows up in "Today's log".
      await addWater(publicId, { date: input.date, amountMl: input.amountMl, drinkName: 'Water' });
      break;

    case 'sleep':
      await db
        .insert(dailyActivity)
        .values({ userId, activityDate: input.date, sleepMinutes: input.minutes })
        .onDuplicateKeyUpdate({ set: { sleepMinutes: input.minutes } });
      break;

    case 'weight': {
      const weight = String(input.weightKg);
      await db
        .insert(bodyMeasurements)
        .values({ userId, measuredOn: input.date, weightKg: weight })
        .onDuplicateKeyUpdate({ set: { weightKg: weight } });
      // Keep the profile's current weight in step with the latest entry.
      await db
        .insert(memberProfiles)
        .values({ userId, weightKg: weight })
        .onDuplicateKeyUpdate({ set: { weightKg: weight } });
      break;
    }
  }

  return getDaily(publicId, input.date);
}
