import { and, asc, eq, like } from 'drizzle-orm';
import { db } from '../../db/client/index.js';
import { exercises } from '../../db/schema/index.js';

export type ExerciseSummary = {
  id: number;
  name: string;
  muscleGroup: string;
  equipment: string | null;
  imageUrl: string | null;
};

/** Escapes % and _ so a search for "100%" matches the text, not "anything". */
const escapeLike = (text: string) => text.replace(/[\\%_]/g, (char) => `\\${char}`);

/** The exercise library, for the picker in the workout builder. */
export async function listExercises(search?: string): Promise<ExerciseSummary[]> {
  const term = search?.trim();
  return db
    .select({
      id: exercises.id,
      name: exercises.name,
      muscleGroup: exercises.muscleGroup,
      equipment: exercises.equipment,
      imageUrl: exercises.imageUrl,
    })
    .from(exercises)
    .where(
      term
        ? and(eq(exercises.isActive, true), like(exercises.name, `%${escapeLike(term)}%`))
        : eq(exercises.isActive, true),
    )
    .orderBy(asc(exercises.name))
    .limit(60);
}
