import { and, asc, desc, eq, gte, sql } from 'drizzle-orm';
import { db } from '../../db/client/index.js';
import { bodyMeasurements, workoutLogSets, workoutLogs } from '../../db/schema/index.js';
import { addDays, diffDays, startOfMonth, startOfWeek, toLocalDay } from '../../lib/dates/index.js';
import { getGoals, requireUserId } from '../users/user-lookup.js';
import type { OverviewQuery } from './stats.schemas.js';

export type OverviewResponse = {
  workoutsThisMonth: number;
  /** This month minus last month (same number of days so far). */
  workoutsDelta: number;
  weightKg: number | null;
  /** Latest weight minus the weight about 30 days earlier (or the oldest entry). */
  weightDeltaKg: number | null;
  streak: { current: number; best: number };
  prsThisMonth: number;
  totalPrs: number;
  totalWorkouts: number;
  totalVolumeKg: number;
  /** True once a workout was started before 7:00. */
  earlyBird: boolean;
  weeklyWorkoutGoal: number;
  /** Of the last 12 full weeks, how many reached the weekly workout goal. */
  weeksGoalHit: number;
  /** Minutes trained per week, oldest first, the current week last. */
  trainingLoad: { label: string; minutes: number; current: boolean }[];
  /** Local days with at least one workout over the last 120 days, for the streak calendar. */
  activeDays: string[];
};

const HISTORY_DAYS = 400;
const LOAD_WEEKS = 8;

/** Current streak (alive if today or yesterday was active) and best streak, in days. */
export function computeStreaks(days: Set<string>, today: string): { current: number; best: number } {
  let current = 0;
  let cursor = days.has(today) ? today : addDays(today, -1);
  while (days.has(cursor)) {
    current += 1;
    cursor = addDays(cursor, -1);
  }

  let best = 0;
  let run = 0;
  let previous: string | null = null;
  for (const day of [...days].sort()) {
    run = previous && diffDays(previous, day) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    previous = day;
  }
  return { current, best: Math.max(best, current) };
}

export async function getOverview(publicId: string, query: OverviewQuery): Promise<OverviewResponse> {
  const userId = await requireUserId(publicId);
  const goals = await getGoals(userId);
  const today = query.date;
  const since = new Date(Date.now() - HISTORY_DAYS * 24 * 60 * 60 * 1000);

  const logs = await db
    .select({ id: workoutLogs.id, startedAt: workoutLogs.startedAt, endedAt: workoutLogs.endedAt })
    .from(workoutLogs)
    .where(and(eq(workoutLogs.userId, userId), gte(workoutLogs.startedAt, since)))
    .orderBy(asc(workoutLogs.startedAt));

  // Heaviest weight per exercise in each workout, oldest first, for personal records.
  const tops = await db
    .select({
      startedAt: workoutLogs.startedAt,
      exerciseId: workoutLogSets.exerciseId,
      maxKg: sql<string | null>`MAX(${workoutLogSets.weightKg})`,
      volume: sql<string>`COALESCE(SUM(${workoutLogSets.weightKg} * ${workoutLogSets.reps}), 0)`,
    })
    .from(workoutLogSets)
    .innerJoin(workoutLogs, eq(workoutLogSets.workoutLogId, workoutLogs.id))
    .where(and(eq(workoutLogs.userId, userId), gte(workoutLogs.startedAt, since)))
    .groupBy(workoutLogs.id, workoutLogs.startedAt, workoutLogSets.exerciseId)
    .orderBy(asc(workoutLogs.startedAt));

  const [allTime] = await db
    .select({ count: sql<string>`COUNT(*)` })
    .from(workoutLogs)
    .where(eq(workoutLogs.userId, userId));

  const tz = query.tzOffset;
  const entries = logs.map((log) => {
    const local = new Date(log.startedAt.getTime() - tz * 60 * 1000);
    return {
      day: toLocalDay(log.startedAt, tz),
      hour: local.getUTCHours(),
      minutes: log.endedAt ? Math.max(0, Math.round((log.endedAt.getTime() - log.startedAt.getTime()) / 60000)) : 0,
    };
  });
  const days = new Set(entries.map((e) => e.day));

  // Workouts this month vs the same stretch of last month.
  const monthStart = startOfMonth(today);
  const dayOfMonth = diffDays(monthStart, today);
  const lastMonthStart = startOfMonth(addDays(monthStart, -1));
  const lastMonthSameDay = addDays(lastMonthStart, dayOfMonth);
  const workoutsThisMonth = entries.filter((e) => e.day >= monthStart && e.day <= today).length;
  const workoutsLastMonth = entries.filter((e) => e.day >= lastMonthStart && e.day <= lastMonthSameDay && e.day < monthStart).length;

  // Personal records: an exercise's heaviest set beating everything before it.
  const best = new Map<number, number>();
  let totalPrs = 0;
  let prsThisMonth = 0;
  let totalVolumeKg = 0;
  for (const top of tops) {
    totalVolumeKg += Number(top.volume);
    const kg = top.maxKg === null ? null : Number(top.maxKg);
    if (kg === null || kg <= 0) continue;
    const previous = best.get(top.exerciseId);
    if (previous !== undefined && kg > previous) {
      totalPrs += 1;
      if (toLocalDay(top.startedAt, tz) >= monthStart) prsThisMonth += 1;
    }
    if (previous === undefined || kg > previous) best.set(top.exerciseId, kg);
  }

  // Minutes per week for the last 8 weeks.
  const thisWeek = startOfWeek(today);
  const trainingLoad = Array.from({ length: LOAD_WEEKS }, (_, i) => {
    const start = addDays(thisWeek, (i - (LOAD_WEEKS - 1)) * 7);
    const end = addDays(start, 6);
    return {
      label: `W${i + 1}`,
      minutes: entries.filter((e) => e.day >= start && e.day <= end).reduce((sum, e) => sum + e.minutes, 0),
      current: i === LOAD_WEEKS - 1,
    };
  });

  let weeksGoalHit = 0;
  for (let i = 1; i <= 12; i += 1) {
    const start = addDays(thisWeek, -7 * i);
    const end = addDays(start, 6);
    if (entries.filter((e) => e.day >= start && e.day <= end).length >= goals.weeklyWorkoutGoal) weeksGoalHit += 1;
  }

  // Weight: the latest entry against the one about 30 days before it.
  const weights = await db
    .select({ day: bodyMeasurements.measuredOn, kg: bodyMeasurements.weightKg })
    .from(bodyMeasurements)
    .where(and(eq(bodyMeasurements.userId, userId), sql`${bodyMeasurements.weightKg} IS NOT NULL`))
    .orderBy(desc(bodyMeasurements.measuredOn))
    .limit(120);
  const latest = weights[0];
  const earlier = latest
    ? (weights.find((w) => diffDays(w.day, latest.day) >= 30) ?? weights[weights.length - 1])
    : undefined;
  const weightKg = latest?.kg ? Number(latest.kg) : null;
  const weightDeltaKg =
    weightKg !== null && earlier?.kg && earlier !== latest ? Math.round((weightKg - Number(earlier.kg)) * 10) / 10 : null;

  const calendarFrom = addDays(today, -120);
  return {
    workoutsThisMonth,
    workoutsDelta: workoutsThisMonth - workoutsLastMonth,
    weightKg,
    weightDeltaKg,
    streak: computeStreaks(days, today),
    prsThisMonth,
    totalPrs,
    totalWorkouts: Number(allTime?.count ?? 0),
    totalVolumeKg: Math.round(totalVolumeKg),
    earlyBird: entries.some((e) => e.hour < 7),
    weeklyWorkoutGoal: goals.weeklyWorkoutGoal,
    weeksGoalHit,
    trainingLoad,
    activeDays: [...days].filter((day) => day >= calendarFrom && day <= today).sort(),
  };
}
