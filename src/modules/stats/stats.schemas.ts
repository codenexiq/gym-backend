import { z } from 'zod';

export const progressQuerySchema = z.object({
  range: z.enum(['week', 'month', 'year']).default('week'),
  // The member's "today"; the period is the week/month/year that contains it.
  date: z.iso.date(),
  // Same meaning as JavaScript's Date#getTimezoneOffset (UTC minus local, in minutes).
  tzOffset: z.coerce.number().int().min(-840).max(840).default(0),
});

export type ProgressQuery = z.infer<typeof progressQuerySchema>;

export const overviewQuerySchema = z.object({
  date: z.iso.date(),
  tzOffset: z.coerce.number().int().min(-840).max(840).default(0),
});

export type OverviewQuery = z.infer<typeof overviewQuerySchema>;

const size = z.coerce.number().min(10).max(300).optional();

// A body entry for one day; at least one value.
export const measurementSchema = z
  .object({
    date: z.iso.date(),
    weightKg: z.coerce.number().min(20).max(400).optional(),
    bodyFatPercent: z.coerce.number().min(2).max(70).optional(),
    chestCm: size,
    waistCm: size,
    hipsCm: size,
    armCm: size,
    thighCm: size,
  })
  .refine((data) => Object.keys(data).some((key) => key !== 'date' && data[key as keyof typeof data] !== undefined), {
    error: 'Enter at least one value',
  });

export type MeasurementInput = z.infer<typeof measurementSchema>;
