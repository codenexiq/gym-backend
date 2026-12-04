/*
 * The gym-wide catalog every member sees: exercises with instructions, the public workouts on the
 * Workouts tab, and the first articles for the Home feed. It never touches anyone's own data.
 *
 * Safe to run again and again: exercises and workouts are refreshed in place, articles are only
 * added to an empty table. The live server runs it on start when SEED_CATALOG=true.
 */
import { count, eq } from 'drizzle-orm';
import { db } from '../client/index.js';
import { articles, exercises, workoutPlanExercises, workoutPlans } from '../schema/index.js';
import { exerciseCatalog, photo, planCatalog } from './workout-catalog.js';

const articleCatalog = [
  {
    tag: 'nutrition',
    title: '5 Protein-Packed Breakfasts to Fuel Your Morning Workout',
    description:
      'Start the day strong with quick, high-protein meals. From Greek yogurt bowls to egg wraps, these ideas keep you full and help your muscles recover.',
    image: photo('photo-1490645935967-10de6ba17061'),
    author: 'Maya Collins',
    daysAgo: 2,
  },
  {
    tag: 'training',
    title: 'Progressive Overload Explained: Lift Smarter, Not Just Heavier',
    description:
      'Adding weight is only one way to progress. Learn how reps, sets, tempo and rest can all move you forward without risking injury.',
    image: photo('photo-1581009146145-b5ef050c2e1e'),
    author: 'Daniel Reyes',
    daysAgo: 5,
  },
  {
    tag: 'recovery',
    title: 'Why Rest Days Are the Secret to Building Muscle',
    description:
      'Muscles grow while you recover, not while you train. Here is how to rest well, sleep better and come back stronger.',
    image: photo('photo-1599058917212-d750089bc07e'),
    author: 'Aisha Khan',
    daysAgo: 9,
  },
  {
    tag: 'running',
    title: 'From Couch to 5K: A Friendly Guide for Beginners',
    description:
      'A simple eight-week plan that mixes walking and jogging, so you build endurance steadily and enjoy every run.',
    image: photo('photo-1476480862126-209bfaa8edc8'),
    author: 'Daniel Reyes',
    daysAgo: 14,
  },
] as const;

const slugify = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '');

export async function seedCatalog(): Promise<void> {
  // Exercises with their instructions (safe to run repeatedly; existing rows are refreshed).
  for (const exercise of exerciseCatalog) {
    const content = {
      muscleGroup: exercise.muscleGroup,
      secondaryMuscles: exercise.secondary || null,
      equipment: exercise.equipment,
      difficulty: 'intermediate' as const,
      instructions: exercise.steps.join('\n'),
      tip: exercise.tip,
      imageUrl: photo(exercise.image),
    };
    await db
      .insert(exercises)
      .values({ name: exercise.name, slug: slugify(exercise.name), ...content })
      .onDuplicateKeyUpdate({ set: content });
  }
  const exerciseRows = await db.select().from(exercises);
  const byName = new Map(exerciseRows.map((row) => [row.name, row.id]));
  const plannedKg = new Map(exerciseCatalog.map((exercise) => [exercise.name, exercise.kg]));

  // Gym-wide workouts shown on Home and the Workouts tab. Existing ones are updated in place,
  // with their exercise lists rebuilt from the catalog.
  const existingPlans = await db.select().from(workoutPlans).where(eq(workoutPlans.isPublic, true));
  const plansByName = new Map(existingPlans.map((p) => [p.name, p]));
  for (const entry of planCatalog) {
    const content = {
      description: entry.description,
      category: entry.category,
      level: entry.level,
      estimatedMinutes: entry.minutes,
      estimatedCalories: entry.calories,
      imageUrl: photo(entry.image),
      isPublic: true,
    };

    let planId: number;
    const found = plansByName.get(entry.name);
    if (found) {
      planId = found.id;
      await db.update(workoutPlans).set(content).where(eq(workoutPlans.id, planId));
      await db.delete(workoutPlanExercises).where(eq(workoutPlanExercises.workoutPlanId, planId));
    } else {
      const result = await db.insert(workoutPlans).values({ name: entry.name, ...content });
      planId = Number(result[0].insertId);
    }

    await db.insert(workoutPlanExercises).values(
      entry.moves.map((move, index) => {
        const kg = plannedKg.get(move.name);
        return {
          workoutPlanId: planId,
          exerciseId: byName.get(move.name)!,
          // The same move can appear twice in a circuit, so the position keeps each row unique.
          position: index + 1,
          sets: move.sets,
          reps: String(move.reps),
          restSeconds: 90,
          weightKg: kg === null || kg === undefined ? null : String(kg),
        };
      }),
    );
  }
  // Articles for the Home feed (only when there are none yet).
  const [{ total: articleTotal } = { total: 0 }] = await db.select({ total: count() }).from(articles);
  if (articleTotal === 0) {
    await db.insert(articles).values(
      articleCatalog.map((entry) => ({
        tag: entry.tag,
        title: entry.title,
        description: entry.description,
        imageUrl: entry.image,
        authorName: entry.author,
        publishedAt: new Date(Date.now() - entry.daysAgo * 24 * 60 * 60 * 1000),
      })),
    );
  }

}
