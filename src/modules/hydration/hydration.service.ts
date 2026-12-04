import { and, asc, eq, sql } from 'drizzle-orm';
import { db } from '../../db/client/index.js';
import { dailyActivity, waterLogs } from '../../db/schema/index.js';
import { getGoals, requireUserId } from '../users/user-lookup.js';
import type { AddWaterInput } from './hydration.schemas.js';

/** One glass in the grid on the Hydration screen. */
export const GLASS_ML = 250;
const MAX_DAILY_ML = 20000;

export type HydrationDaily = {
  date: string;
  totalMl: number;
  goalMl: number;
  glassMl: number;
  entries: { id: number; amountMl: number; drinkName: string; loggedAt: string }[];
};

export async function getDaily(publicId: string, date: string): Promise<HydrationDaily> {
  const userId = await requireUserId(publicId);
  const goals = await getGoals(userId);

  const [activity] = await db
    .select({ waterMl: dailyActivity.waterMl })
    .from(dailyActivity)
    .where(and(eq(dailyActivity.userId, userId), eq(dailyActivity.activityDate, date)))
    .limit(1);

  const entries = await db
    .select()
    .from(waterLogs)
    .where(and(eq(waterLogs.userId, userId), eq(waterLogs.logDate, date)))
    .orderBy(asc(waterLogs.loggedAt), asc(waterLogs.id));

  return {
    date,
    totalMl: activity?.waterMl ?? 0,
    goalMl: goals.dailyWaterGoalMl,
    glassMl: GLASS_ML,
    entries: entries.map((row) => ({
      id: row.id,
      amountMl: row.amountMl,
      drinkName: row.drinkName,
      loggedAt: row.loggedAt.toISOString(),
    })),
  };
}

/** Records one drink and adds it to the day's total, together or not at all. */
export async function addWater(publicId: string, input: AddWaterInput): Promise<HydrationDaily> {
  const userId = await requireUserId(publicId);

  await db.transaction(async (tx) => {
    await tx.insert(waterLogs).values({
      userId,
      logDate: input.date,
      loggedAt: new Date(),
      amountMl: input.amountMl,
      drinkName: input.drinkName,
    });
    // Add atomically, so two quick taps never overwrite each other.
    await tx
      .insert(dailyActivity)
      .values({ userId, activityDate: input.date, waterMl: input.amountMl })
      .onDuplicateKeyUpdate({
        set: { waterMl: sql`LEAST(${dailyActivity.waterMl} + ${input.amountMl}, ${MAX_DAILY_ML})` },
      });
  });

  return getDaily(publicId, input.date);
}
