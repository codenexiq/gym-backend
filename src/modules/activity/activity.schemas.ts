import { z } from 'zod';

const day = z.iso.date();

export const dailyQuerySchema = z.object({ date: day });

// One endpoint, three kinds of quick log. `type` decides which fields are required.
export const quickLogSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('water'),
    date: day,
    amountMl: z.coerce.number().int().min(1).max(2000),
  }),
  z.object({
    type: z.literal('sleep'),
    date: day,
    minutes: z.coerce.number().int().min(0).max(1440),
  }),
  z.object({
    type: z.literal('weight'),
    date: day,
    weightKg: z.coerce.number().min(20).max(400),
  }),
]);

export type QuickLogInput = z.infer<typeof quickLogSchema>;
