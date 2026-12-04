/*
 * Development-only demo data for ONE existing account:
 *   npm run db:seed -- you@example.com
 *
 * Refreshes the gym catalog (see catalog.ts), then fills the account with
 * 5 weeks of daily activity and workouts, plus a week of meals and drinks, so the Home, Daily
 * activity, Weekly progress, Calories, Steps and Hydration screens have something to show.
 * It REPLACES that account's existing activity, workout, step, meal and drink history.
 */
import { eq } from 'drizzle-orm';
import { isProduction } from '../../config/env/index.js';
import { addDays, formatDay, localDayStartUtc } from '../../lib/dates/index.js';
import { db, pool } from '../client/index.js';
import {
  dailyActivity,
  exercises,
  mealLogs,
  stepsHourly,
  users,
  waterLogs,
  workoutLogSets,
  workoutLogs,
  workoutPlans,
} from '../schema/index.js';
import { seedCatalog } from './catalog.js';

if (isProduction) {
  console.error('Refusing to seed demo data in production.');
  process.exit(1);
}

const email = process.argv[2]?.trim().toLowerCase() ?? '';
if (!email) {
  console.error('Usage: npm run db:seed -- <email of an existing account>');
  process.exit(1);
}

// Small deterministic random generator, so reruns produce the same demo data.
function createRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const random = createRandom(42);
const between = (min: number, max: number) => Math.round(min + random() * (max - min));


async function main() {
  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (!user) throw new Error(`No account found for ${email}. Register it in the app first.`);

  await seedCatalog();
  const exerciseRows = await db.select().from(exercises);
  const byName = new Map(exerciseRows.map((row) => [row.name, row.id]));
  const publicPlans = await db.select().from(workoutPlans).where(eq(workoutPlans.isPublic, true));
  const plan = publicPlans.find((p) => p.name === 'Upper Body Power')!;

  // Replace this account's activity and workout history.
  await db.delete(dailyActivity).where(eq(dailyActivity.userId, user.id));
  await db.delete(workoutLogs).where(eq(workoutLogs.userId, user.id));
  await db.delete(stepsHourly).where(eq(stepsHourly.userId, user.id));
  await db.delete(waterLogs).where(eq(waterLogs.userId, user.id));
  await db.delete(mealLogs).where(eq(mealLogs.userId, user.id));

  const tzOffset = new Date().getTimezoneOffset();
  const today = formatDay(new Date(Date.now() - tzOffset * 60 * 1000));
  const liftIds = ['Bench Press', 'Overhead Press', 'Barbell Row', 'Bicep Curl'].map((n) => byName.get(n)!);

  let workoutCount = 0;
  for (let back = 34; back >= 0; back -= 1) {
    const day = addDays(today, -back);

    // Today matches the design mock-ups; earlier days are varied.
    const isToday = back === 0;
    const steps = isToday ? 8420 : between(4500, 12500);

    // Drinks for the last week. The day's total is exactly the sum of its entries.
    const drinks =
      back > 6
        ? []
        : isToday
          ? [
              { hour: 8, minute: 10, ml: 500, name: 'Water' },
              { hour: 10, minute: 30, ml: 250, name: 'Green tea' },
              { hour: 13, minute: 0, ml: 500, name: 'Water' },
              { hour: 16, minute: 20, ml: 350, name: 'Water' },
            ]
          : [8, 11, 14, 18].map((hour) => ({
              hour,
              minute: between(0, 55),
              ml: [250, 330, 500][between(0, 2)]!,
              name: 'Water',
            }));
    const drinkTotal = drinks.reduce((sum, drink) => sum + drink.ml, 0);

    await db.insert(dailyActivity).values({
      userId: user.id,
      activityDate: day,
      steps,
      caloriesBurned: isToday ? 1840 : between(1400, 2500),
      activeMinutes: isToday ? 108 : between(25, 130),
      waterMl: back > 6 ? between(900, 3000) : drinkTotal,
      sleepMinutes: isToday ? 420 : between(330, 540),
      avgHeartRate: isToday ? 92 : between(68, 112),
    });

    if (drinks.length > 0) {
      await db.insert(waterLogs).values(
        drinks.map((drink) => ({
          userId: user.id,
          logDate: day,
          loggedAt: new Date(
            localDayStartUtc(day, tzOffset).getTime() + (drink.hour * 60 + drink.minute) * 60 * 1000,
          ),
          amountMl: drink.ml,
          drinkName: drink.name,
        })),
      );
    }

    // Steps by hour (6am-9pm): random weights, rounded so the hours add up to the daily total.
    const hours = Array.from({ length: 16 }, (_, i) => i + 6);
    const weights = hours.map(() => between(1, 10));
    const peak = weights.indexOf(Math.max(...weights));
    const weightSum = weights.reduce((sum, w) => sum + w, 0);
    const perHour = weights.map((w) => Math.floor((steps * w) / weightSum));
    perHour[peak] = (perHour[peak] ?? 0) + (steps - perHour.reduce((sum, s) => sum + s, 0));
    await db.insert(stepsHourly).values(
      hours.map((hour, i) => ({
        userId: user.id,
        activityDate: day,
        hour,
        steps: perHour[i] ?? 0,
      })),
    );

    // Meals for the last week. Today's totals match the Calories mock-up:
    // 1,360 kcal eaten, protein 98 g, carbs 142 g, fat 41 g.
    if (back <= 6) {
      const meals = isToday
        ? [
            { mealType: 'breakfast', name: 'Greek yogurt bowl', calories: 420, proteinG: 28, carbsG: 45, fatG: 8 },
            { mealType: 'lunch', name: 'Chicken avocado salad', calories: 640, proteinG: 45, carbsG: 52, fatG: 20 },
            { mealType: 'snack', name: 'Protein shake & banana', calories: 300, proteinG: 25, carbsG: 45, fatG: 13 },
          ]
        : [
            { mealType: 'breakfast', name: 'Oats with berries', calories: between(350, 480), proteinG: between(15, 30), carbsG: between(40, 70), fatG: between(6, 14) },
            { mealType: 'lunch', name: 'Grilled chicken & rice', calories: between(550, 750), proteinG: between(35, 55), carbsG: between(50, 80), fatG: between(12, 24) },
            { mealType: 'dinner', name: 'Salmon & vegetables', calories: between(600, 800), proteinG: between(35, 50), carbsG: between(30, 60), fatG: between(20, 35) },
          ];
      await db.insert(mealLogs).values(
        meals.map((meal) => ({
          userId: user.id,
          mealDate: day,
          mealType: meal.mealType as 'breakfast' | 'lunch' | 'dinner' | 'snack',
          name: meal.name,
          calories: meal.calories,
          proteinG: String(meal.proteinG),
          carbsG: String(meal.carbsG),
          fatG: String(meal.fatG),
        })),
      );
    }

    // Train most days, rest roughly one day in four.
    if (random() < 0.28 && !isToday) continue;
    const startedAt = new Date(localDayStartUtc(day, tzOffset).getTime() + 7 * 60 * 60 * 1000);
    const endedAt = new Date(startedAt.getTime() + between(35, 70) * 60 * 1000);
    const log = await db.insert(workoutLogs).values({
      userId: user.id,
      workoutPlanId: plan!.id,
      startedAt,
      endedAt,
    });
    const logId = Number(log[0].insertId);
    await db.insert(workoutLogSets).values(
      liftIds.flatMap((exerciseId) =>
        [1, 2, 3].map((setNumber) => ({
          workoutLogId: logId,
          exerciseId,
          setNumber,
          reps: between(6, 12),
          weightKg: String(between(20, 85)),
        })),
      ),
    );
    workoutCount += 1;
  }

  console.log(
    `Seeded ${email}: 35 days of activity, ${workoutCount} workouts, hourly steps, and 7 days of meals and drinks (today = ${today}).`,
  );
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
