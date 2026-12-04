import { and, eq, gte, lt, lte, sql } from 'drizzle-orm';
import { db } from '../../db/client/index.js';
import { dailyActivity, workoutLogSets, workoutLogs } from '../../db/schema/index.js';
import {
  addDays,
  diffDays,
  endOfMonth,
  localDayStartUtc,
  startOfMonth,
  startOfWeek,
  toLocalDay,
} from '../../lib/dates/index.js';
import { getGoals, requireUserId } from '../users/user-lookup.js';
import type { ProgressQuery } from './stats.schemas.js';

type Range = ProgressQuery['range'];
type Period = { start: string; end: string }; // inclusive local days
type Bucket = Period & { label: string };

export type ProgressResponse = {
  range: Range;
  periodStart: string;
  periodEnd: string;
  workoutsDone: number;
  workoutsGoal: number;
  workoutsDeltaPercent: number | null;
  /** Minutes trained per bucket: days of the week, weeks of the month, or months of the year. */
  bars: { label: string; value: number; highlighted: boolean }[];
  totalVolumeKg: number;
  volumeDeltaKg: number;
  caloriesBurned: number;
  caloriesDeltaPercent: number | null;
  timeTrainedMinutes: number;
  timeDeltaMinutes: number;
};

const WEEKDAY_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const MONTH_LABELS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];

function buildPeriods(range: Range, anchor: string) {
  if (range === 'week') {
    const start = startOfWeek(anchor);
    const current: Period = { start, end: addDays(start, 6) };
    const previous: Period = { start: addDays(start, -7), end: addDays(start, -1) };
    const buckets: Bucket[] = WEEKDAY_LABELS.map((label, i) => {
      const day = addDays(start, i);
      return { label, start: day, end: day };
    });
    return { current, previous, buckets };
  }

  if (range === 'month') {
    const start = startOfMonth(anchor);
    const end = endOfMonth(anchor);
    const prevEnd = addDays(start, -1);
    const buckets: Bucket[] = [];
    for (let i = 0; addDays(start, i * 7) <= end; i += 1) {
      const bucketStart = addDays(start, i * 7);
      const bucketEnd = addDays(bucketStart, 6) > end ? end : addDays(bucketStart, 6);
      buckets.push({ label: `W${i + 1}`, start: bucketStart, end: bucketEnd });
    }
    return {
      current: { start, end },
      previous: { start: startOfMonth(prevEnd), end: prevEnd },
      buckets,
    };
  }

  const year = Number(anchor.slice(0, 4));
  const buckets: Bucket[] = MONTH_LABELS.map((label, i) => {
    const start = `${year}-${String(i + 1).padStart(2, '0')}-01`;
    return { label, start, end: endOfMonth(start) };
  });
  return {
    current: { start: `${year}-01-01`, end: `${year}-12-31` },
    previous: { start: `${year - 1}-01-01`, end: `${year - 1}-12-31` },
    buckets,
  };
}

type LoadedLog = { day: string; minutes: number; volumeKg: number };

async function loadPeriod(userId: number, period: Period, tzOffset: number) {
  const from = localDayStartUtc(period.start, tzOffset);
  const to = localDayStartUtc(addDays(period.end, 1), tzOffset);

  const rows = await db
    .select({
      startedAt: workoutLogs.startedAt,
      endedAt: workoutLogs.endedAt,
      volume: sql<string>`COALESCE(SUM(${workoutLogSets.weightKg} * ${workoutLogSets.reps}), 0)`,
    })
    .from(workoutLogs)
    .leftJoin(workoutLogSets, eq(workoutLogSets.workoutLogId, workoutLogs.id))
    .where(
      and(
        eq(workoutLogs.userId, userId),
        gte(workoutLogs.startedAt, from),
        lt(workoutLogs.startedAt, to),
      ),
    )
    .groupBy(workoutLogs.id, workoutLogs.startedAt, workoutLogs.endedAt);

  const logs: LoadedLog[] = rows.map((row) => ({
    day: toLocalDay(row.startedAt, tzOffset),
    minutes: row.endedAt
      ? Math.max(0, Math.round((row.endedAt.getTime() - row.startedAt.getTime()) / 60000))
      : 0,
    volumeKg: Number(row.volume),
  }));

  const [calories] = await db
    .select({ total: sql<string>`COALESCE(SUM(${dailyActivity.caloriesBurned}), 0)` })
    .from(dailyActivity)
    .where(
      and(
        eq(dailyActivity.userId, userId),
        gte(dailyActivity.activityDate, period.start),
        lte(dailyActivity.activityDate, period.end),
      ),
    );

  return {
    logs,
    workouts: logs.length,
    minutes: logs.reduce((sum, l) => sum + l.minutes, 0),
    volumeKg: Math.round(logs.reduce((sum, l) => sum + l.volumeKg, 0)),
    calories: Number(calories?.total ?? 0),
  };
}

/** Percent change versus the previous period; null when there is nothing to compare with. */
const deltaPercent = (current: number, previous: number): number | null =>
  previous > 0 ? Math.round(((current - previous) / previous) * 100) : null;

export async function getProgress(publicId: string, query: ProgressQuery): Promise<ProgressResponse> {
  const userId = await requireUserId(publicId);
  const goals = await getGoals(userId);
  const { current, previous, buckets } = buildPeriods(query.range, query.date);

  const [now, before] = await Promise.all([
    loadPeriod(userId, current, query.tzOffset),
    loadPeriod(userId, previous, query.tzOffset),
  ]);

  // The weekly target scaled to the length of the period (a month is about 4.3 weeks).
  const days = diffDays(current.start, current.end) + 1;
  const workoutsGoal = Math.round((goals.weeklyWorkoutGoal * days) / 7);

  return {
    range: query.range,
    periodStart: current.start,
    periodEnd: current.end,
    workoutsDone: now.workouts,
    workoutsGoal,
    workoutsDeltaPercent: deltaPercent(now.workouts, before.workouts),
    bars: buckets.map((bucket) => ({
      label: bucket.label,
      value: now.logs
        .filter((log) => log.day >= bucket.start && log.day <= bucket.end)
        .reduce((sum, log) => sum + log.minutes, 0),
      highlighted: query.date >= bucket.start && query.date <= bucket.end,
    })),
    totalVolumeKg: now.volumeKg,
    volumeDeltaKg: now.volumeKg - before.volumeKg,
    caloriesBurned: now.calories,
    caloriesDeltaPercent: deltaPercent(now.calories, before.calories),
    timeTrainedMinutes: now.minutes,
    timeDeltaMinutes: now.minutes - before.minutes,
  };
}
