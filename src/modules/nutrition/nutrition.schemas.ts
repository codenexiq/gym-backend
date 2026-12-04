import { z } from 'zod';
import { mealTypes } from '../../db/schema/meal-logs/index.js';

export const nutritionQuerySchema = z.object({ date: z.iso.date() });

export const addMealSchema = z.object({
  date: z.iso.date(),
  mealType: z.enum(mealTypes),
  name: z.string().trim().min(1, 'Enter what you ate').max(150),
  calories: z.coerce.number().int().min(0).max(10000),
  proteinG: z.coerce.number().min(0).max(1000).default(0),
  carbsG: z.coerce.number().min(0).max(1000).default(0),
  fatG: z.coerce.number().min(0).max(1000).default(0),
});

export type AddMealInput = z.infer<typeof addMealSchema>;
