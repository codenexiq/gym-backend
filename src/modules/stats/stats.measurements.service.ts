import { desc, eq } from 'drizzle-orm';
import { db } from '../../db/client/index.js';
import { bodyMeasurements, memberProfiles } from '../../db/schema/index.js';
import { requireUserId } from '../users/user-lookup.js';
import type { MeasurementInput } from './stats.schemas.js';

export type MeasurementEntry = {
  date: string;
  weightKg: number | null;
  bodyFatPercent: number | null;
  chestCm: number | null;
  waistCm: number | null;
  hipsCm: number | null;
  armCm: number | null;
  thighCm: number | null;
};

const num = (value: string | null): number | null => (value === null ? null : Number(value));

/** The member's body entries, newest first (one per day, at most a year's worth). */
export async function listMeasurements(publicId: string): Promise<MeasurementEntry[]> {
  const userId = await requireUserId(publicId);
  const rows = await db
    .select()
    .from(bodyMeasurements)
    .where(eq(bodyMeasurements.userId, userId))
    .orderBy(desc(bodyMeasurements.measuredOn))
    .limit(365);
  return rows.map((row) => ({
    date: row.measuredOn,
    weightKg: num(row.weightKg),
    bodyFatPercent: num(row.bodyFatPercent),
    chestCm: num(row.chestCm),
    waistCm: num(row.waistCm),
    hipsCm: num(row.hipsCm),
    armCm: num(row.armCm),
    thighCm: num(row.thighCm),
  }));
}

/**
 * Saves the values given for a day. Values left out keep what that day already had, so weight
 * and sizes can be logged separately.
 */
export async function saveMeasurement(publicId: string, input: MeasurementInput): Promise<MeasurementEntry[]> {
  const userId = await requireUserId(publicId);
  const fields = {
    weightKg: input.weightKg,
    bodyFatPercent: input.bodyFatPercent,
    chestCm: input.chestCm,
    waistCm: input.waistCm,
    hipsCm: input.hipsCm,
    armCm: input.armCm,
    thighCm: input.thighCm,
  };
  const set: Record<string, string> = {};
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined) set[key] = String(value);
  }

  await db
    .insert(bodyMeasurements)
    .values({ userId, measuredOn: input.date, ...set })
    .onDuplicateKeyUpdate({ set: Object.keys(set).length > 0 ? set : { measuredOn: input.date } });

  // Keep the profile's current weight in step with the latest entry.
  if (input.weightKg !== undefined) {
    const [latest] = await db
      .select({ day: bodyMeasurements.measuredOn })
      .from(bodyMeasurements)
      .where(eq(bodyMeasurements.userId, userId))
      .orderBy(desc(bodyMeasurements.measuredOn))
      .limit(1);
    if (latest?.day === input.date) {
      const weight = String(input.weightKg);
      await db.insert(memberProfiles).values({ userId, weightKg: weight }).onDuplicateKeyUpdate({ set: { weightKg: weight } });
    }
  }

  return listMeasurements(publicId);
}
