import { z } from 'zod';

export const hydrationQuerySchema = z.object({ date: z.iso.date() });

export const addWaterSchema = z.object({
  date: z.iso.date(),
  amountMl: z.coerce.number().int().min(1).max(2000),
  drinkName: z.string().trim().min(1).max(50).default('Water'),
});

export type AddWaterInput = z.infer<typeof addWaterSchema>;
