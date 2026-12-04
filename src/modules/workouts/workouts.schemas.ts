import { z } from 'zod';
import { fitnessLevels } from '../../db/schema/shared/index.js';
import { workoutCategories } from '../../db/schema/workout-plans/index.js';

export const idParams = z.object({ id: z.uuid() });

export const listQuerySchema = z.object({
  category: z.enum(workoutCategories).optional(),
  level: z.enum(fitnessLevels).optional(),
});

// A custom workout from the builder screen.
export const createWorkoutSchema = z.object({
  name: z.string().trim().min(1, 'Give your workout a name').max(120),
  category: z.enum(workoutCategories).default('strength'),
  level: z.enum(fitnessLevels).default('intermediate'),
  estimatedMinutes: z.coerce.number().int().min(5).max(240),
  exercises: z
    .array(
      z.object({
        exerciseId: z.coerce.number().int().positive(),
        sets: z.coerce.number().int().min(1).max(20),
        reps: z.coerce.number().int().min(1).max(100),
        weightKg: z.coerce.number().min(0).max(1000).nullable().optional(),
      }),
    )
    .min(1, 'Add at least one exercise')
    .max(30),
});

const MAX_WORKOUT_MS = 6 * 60 * 60 * 1000;
const CLOCK_SKEW_MS = 5 * 60 * 1000;

// What the app sends when a live workout ends.
export const completeWorkoutSchema = z
  .object({
    startedAt: z.iso.datetime(),
    endedAt: z.iso.datetime(),
    sets: z
      .array(
        z.object({
          exerciseId: z.coerce.number().int().positive(),
          setNumber: z.coerce.number().int().min(1).max(50),
          reps: z.coerce.number().int().min(0).max(500),
          weightKg: z.coerce.number().min(0).max(1000).nullable().optional(),
        }),
      )
      .max(300),
  })
  .refine((data) => new Date(data.endedAt) >= new Date(data.startedAt), {
    error: 'The workout cannot end before it starts',
    path: ['endedAt'],
  })
  .refine(
    (data) => new Date(data.endedAt).getTime() - new Date(data.startedAt).getTime() <= MAX_WORKOUT_MS,
    { error: 'A workout cannot be longer than 6 hours', path: ['endedAt'] },
  )
  .refine((data) => new Date(data.startedAt).getTime() <= Date.now() + CLOCK_SKEW_MS, {
    error: 'The workout cannot start in the future',
    path: ['startedAt'],
  });

export const ratingSchema = z.object({ rating: z.coerce.number().int().min(1).max(5) });

export type ListQuery = z.infer<typeof listQuerySchema>;
export type CreateWorkoutInput = z.infer<typeof createWorkoutSchema>;
export type CompleteWorkoutInput = z.infer<typeof completeWorkoutSchema>;
