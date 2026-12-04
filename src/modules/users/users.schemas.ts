import { z } from 'zod';
import { activityLevels, fitnessGoals } from '../../db/schema/member-profiles/index.js';
import { genders } from '../../db/schema/users/index.js';

// All fields optional so the onboarding steps can save progressively.
export const updateProfileSchema = z
  .object({
    fullName: z.string().trim().min(2).max(150),
    gender: z.enum(genders),
    age: z.coerce.number().int().min(10).max(120),
    goal: z.enum(fitnessGoals),
    activityLevel: z.enum(activityLevels),
    weightKg: z.coerce.number().min(20).max(400),
    heightCm: z.coerce.number().min(50).max(260),
    completeOnboarding: z.boolean(),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, { error: 'No fields to update' });

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

// A profile photo as base64 (no "data:" prefix). About 4 MB of text is a 3 MB image.
export const avatarSchema = z.object({
  image: z
    .string()
    .min(1)
    .max(4_200_000, 'The image is too large (3 MB max)')
    .regex(/^[A-Za-z0-9+/]+={0,2}$/, 'The image must be base64'),
});
