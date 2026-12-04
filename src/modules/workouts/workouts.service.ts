import { and, asc, count, desc, eq, inArray, isNull, or } from 'drizzle-orm';
import { db } from '../../db/client/index.js';
import {
  exercises,
  favoriteWorkouts,
  memberProfiles,
  workoutLogSets,
  workoutLogs,
  workoutPlanExercises,
  workoutPlans,
} from '../../db/schema/index.js';
import { badRequest, notFound } from '../../lib/http-error/index.js';
import { requireUserId } from '../users/user-lookup.js';
import type { CompleteWorkoutInput, CreateWorkoutInput, ListQuery } from './workouts.schemas.js';

type Level = 'beginner' | 'intermediate' | 'advanced';
export type WorkoutCategory = 'strength' | 'hiit' | 'cardio' | 'mobility' | 'yoga';

export type WorkoutSummary = {
  id: string;
  name: string;
  description: string | null;
  category: WorkoutCategory;
  level: Level;
  estimatedMinutes: number | null;
  estimatedCalories: number | null;
  exerciseCount: number;
  imageUrl: string | null;
  isFavorite: boolean;
};

export type WorkoutExerciseDetail = {
  exerciseId: number;
  position: number;
  name: string;
  muscleGroup: string;
  secondaryMuscles: string[];
  equipment: string | null;
  imageUrl: string | null;
  videoUrl: string | null;
  instructions: string[];
  tip: string | null;
  sets: number | null;
  reps: string | null;
  restSeconds: number | null;
  weightKg: number | null;
};

export type WorkoutDetail = WorkoutSummary & { exercises: WorkoutExerciseDetail[] };

// How the onboarding "activity level" maps to a workout difficulty.
const levelForActivity = {
  beginner: 'beginner',
  active: 'intermediate',
  athlete: 'advanced',
} as const;

const CATEGORY_ORDER: WorkoutCategory[] = ['strength', 'hiit', 'cardio', 'mobility', 'yoga'];
const DEFAULT_REST_SECONDS = 90;
const DEFAULT_BODY_WEIGHT_KG = 70;
// Average effort of weight training, used to estimate calories from time and body weight.
const MET_WEIGHT_TRAINING = 5.5;
const KCAL_PER_MINUTE_ESTIMATE = 7;

/** Plans this member may see: ones written for them, then gym-wide templates. */
const visibleTo = (userId: number) =>
  and(
    isNull(workoutPlans.deletedAt),
    or(eq(workoutPlans.ownerUserId, userId), eq(workoutPlans.isPublic, true)),
  );

async function loadVisiblePlans(userId: number): Promise<(WorkoutSummary & { owned: boolean })[]> {
  const plans = await db
    .select({
      id: workoutPlans.id,
      publicId: workoutPlans.publicId,
      name: workoutPlans.name,
      description: workoutPlans.description,
      category: workoutPlans.category,
      level: workoutPlans.level,
      estimatedMinutes: workoutPlans.estimatedMinutes,
      estimatedCalories: workoutPlans.estimatedCalories,
      imageUrl: workoutPlans.imageUrl,
      ownerUserId: workoutPlans.ownerUserId,
    })
    .from(workoutPlans)
    .where(visibleTo(userId))
    // Own plans first, then oldest first.
    .orderBy(desc(eq(workoutPlans.ownerUserId, userId)), asc(workoutPlans.id))
    .limit(100);
  if (plans.length === 0) return [];

  const ids = plans.map((plan) => plan.id);
  const [counts, favorites] = await Promise.all([
    db
      .select({ planId: workoutPlanExercises.workoutPlanId, total: count() })
      .from(workoutPlanExercises)
      .where(inArray(workoutPlanExercises.workoutPlanId, ids))
      .groupBy(workoutPlanExercises.workoutPlanId),
    db
      .select({ planId: favoriteWorkouts.workoutPlanId })
      .from(favoriteWorkouts)
      .where(and(eq(favoriteWorkouts.userId, userId), inArray(favoriteWorkouts.workoutPlanId, ids))),
  ]);
  const countByPlan = new Map(counts.map((row) => [row.planId, row.total]));
  const favoriteIds = new Set(favorites.map((row) => row.planId));

  return plans.map((plan) => ({
    id: plan.publicId,
    name: plan.name,
    description: plan.description,
    category: plan.category,
    level: plan.level,
    estimatedMinutes: plan.estimatedMinutes,
    estimatedCalories: plan.estimatedCalories,
    exerciseCount: countByPlan.get(plan.id) ?? 0,
    imageUrl: plan.imageUrl,
    isFavorite: favoriteIds.has(plan.id),
    owned: plan.ownerUserId === userId,
  }));
}

const withoutOwned = ({ owned: _owned, ...summary }: WorkoutSummary & { owned: boolean }): WorkoutSummary =>
  summary;

/** Workouts the member can open, optionally filtered, favorites first. */
export async function listWorkouts(publicId: string, filters: ListQuery = {}): Promise<WorkoutSummary[]> {
  const userId = await requireUserId(publicId);
  const plans = await loadVisiblePlans(userId);
  return plans
    .filter((plan) => !filters.category || plan.category === filters.category)
    .filter((plan) => !filters.level || plan.level === filters.level)
    .map(withoutOwned)
    .sort((a, b) => Number(b.isFavorite) - Number(a.isFavorite));
}

export type CategorySummary = { category: WorkoutCategory; count: number; imageUrl: string | null };

/** The tiles on the Workouts screen: how many workouts each category holds, with a cover photo. */
export async function getCategories(publicId: string): Promise<CategorySummary[]> {
  const userId = await requireUserId(publicId);
  const plans = await loadVisiblePlans(userId);
  return CATEGORY_ORDER.map((category) => {
    const inCategory = plans.filter((plan) => plan.category === category);
    return {
      category,
      count: inCategory.length,
      imageUrl: inCategory.find((plan) => plan.imageUrl)?.imageUrl ?? null,
    };
  }).filter((entry) => entry.count > 0);
}

/**
 * Picks the workout to suggest today: a plan written for this member first,
 * otherwise a gym-wide template that matches their level.
 */
export async function getTodayWorkout(publicId: string): Promise<WorkoutSummary | null> {
  const userId = await requireUserId(publicId);

  const [profile] = await db
    .select({ activityLevel: memberProfiles.activityLevel })
    .from(memberProfiles)
    .where(eq(memberProfiles.userId, userId))
    .limit(1);
  const wantedLevel = levelForActivity[profile?.activityLevel ?? 'active'];

  const plans = await loadVisiblePlans(userId);
  const chosen =
    plans.find((plan) => plan.owned) ?? plans.find((plan) => plan.level === wantedLevel) ?? plans[0];
  return chosen ? withoutOwned(chosen) : null;
}

/** One workout with its exercises in order. 404 if it does not exist or is not visible to the member. */
export async function getWorkoutDetail(publicId: string, planPublicId: string): Promise<WorkoutDetail> {
  const userId = await requireUserId(publicId);
  const plans = await loadVisiblePlans(userId);
  const plan = plans.find((candidate) => candidate.id === planPublicId);
  if (!plan) throw notFound('Workout not found');

  const [row] = await db
    .select({ id: workoutPlans.id })
    .from(workoutPlans)
    .where(eq(workoutPlans.publicId, planPublicId))
    .limit(1);

  const moves = await db
    .select({
      exerciseId: exercises.id,
      position: workoutPlanExercises.position,
      name: exercises.name,
      muscleGroup: exercises.muscleGroup,
      secondaryMuscles: exercises.secondaryMuscles,
      equipment: exercises.equipment,
      imageUrl: exercises.imageUrl,
      videoUrl: exercises.videoUrl,
      instructions: exercises.instructions,
      tip: exercises.tip,
      sets: workoutPlanExercises.sets,
      reps: workoutPlanExercises.reps,
      restSeconds: workoutPlanExercises.restSeconds,
      weightKg: workoutPlanExercises.weightKg,
    })
    .from(workoutPlanExercises)
    .innerJoin(exercises, eq(exercises.id, workoutPlanExercises.exerciseId))
    .where(eq(workoutPlanExercises.workoutPlanId, row!.id))
    .orderBy(asc(workoutPlanExercises.position));

  return {
    ...withoutOwned(plan),
    exercises: moves.map((move) => ({
      ...move,
      secondaryMuscles: move.secondaryMuscles ? move.secondaryMuscles.split(',').filter(Boolean) : [],
      instructions: move.instructions ? move.instructions.split('\n').filter(Boolean) : [],
      weightKg: move.weightKg === null ? null : Number(move.weightKg),
    })),
  };
}

/** Saves or removes a plan from the member's favorites. Safe to repeat. */
export async function setFavorite(
  publicId: string,
  planPublicId: string,
  isFavorite: boolean,
): Promise<{ isFavorite: boolean }> {
  const userId = await requireUserId(publicId);

  const [plan] = await db
    .select({ id: workoutPlans.id })
    .from(workoutPlans)
    .where(and(eq(workoutPlans.publicId, planPublicId), visibleTo(userId)))
    .limit(1);
  if (!plan) throw notFound('Workout not found');

  if (isFavorite) {
    await db
      .insert(favoriteWorkouts)
      .values({ userId, workoutPlanId: plan.id })
      .onDuplicateKeyUpdate({ set: { userId } });
  } else {
    await db
      .delete(favoriteWorkouts)
      .where(and(eq(favoriteWorkouts.userId, userId), eq(favoriteWorkouts.workoutPlanId, plan.id)));
  }
  return { isFavorite };
}

/** Creates a private workout from the builder screen. */
export async function createWorkout(publicId: string, input: CreateWorkoutInput): Promise<WorkoutDetail> {
  const userId = await requireUserId(publicId);

  // Every exercise must exist in the library, so a bad id fails clearly instead of as a database error.
  const wanted = [...new Set(input.exercises.map((exercise) => exercise.exerciseId))];
  const found = await db.select({ id: exercises.id }).from(exercises).where(inArray(exercises.id, wanted));
  if (found.length !== wanted.length) throw badRequest('One of the exercises does not exist');

  const planPublicId = await db.transaction(async (tx) => {
    const created = await tx.insert(workoutPlans).values({
      name: input.name,
      category: input.category,
      level: input.level,
      estimatedMinutes: input.estimatedMinutes,
      estimatedCalories: input.estimatedMinutes * KCAL_PER_MINUTE_ESTIMATE,
      ownerUserId: userId,
      createdByUserId: userId,
      isPublic: false,
    });
    const planId = Number(created[0].insertId);

    await tx.insert(workoutPlanExercises).values(
      input.exercises.map((exercise, index) => ({
        workoutPlanId: planId,
        exerciseId: exercise.exerciseId,
        position: index + 1,
        sets: exercise.sets,
        reps: String(exercise.reps),
        restSeconds: DEFAULT_REST_SECONDS,
        weightKg: exercise.weightKg === null || exercise.weightKg === undefined ? null : String(exercise.weightKg),
      })),
    );

    const [row] = await tx
      .select({ publicId: workoutPlans.publicId })
      .from(workoutPlans)
      .where(eq(workoutPlans.id, planId))
      .limit(1);
    return row!.publicId;
  });

  return getWorkoutDetail(publicId, planPublicId);
}

export type CompletedWorkout = {
  logId: string;
  workoutName: string;
  durationSeconds: number;
  caloriesBurned: number;
  volumeKg: number;
  setsDone: number;
};

/** Saves a finished live workout (the sets actually done) and returns the summary shown at the end. */
export async function completeWorkout(
  publicId: string,
  planPublicId: string,
  input: CompleteWorkoutInput,
): Promise<CompletedWorkout> {
  const userId = await requireUserId(publicId);

  const [plan] = await db
    .select({ id: workoutPlans.id, name: workoutPlans.name })
    .from(workoutPlans)
    .where(and(eq(workoutPlans.publicId, planPublicId), visibleTo(userId)))
    .limit(1);
  if (!plan) throw notFound('Workout not found');

  const wanted = [...new Set(input.sets.map((set) => set.exerciseId))];
  if (wanted.length > 0) {
    const found = await db.select({ id: exercises.id }).from(exercises).where(inArray(exercises.id, wanted));
    if (found.length !== wanted.length) throw badRequest('One of the exercises does not exist');
  }
  const seen = new Set<string>();
  for (const set of input.sets) {
    const key = `${set.exerciseId}:${set.setNumber}`;
    if (seen.has(key)) throw badRequest('The same set was sent twice');
    seen.add(key);
  }

  const startedAt = new Date(input.startedAt);
  const endedAt = new Date(input.endedAt);

  const logPublicId = await db.transaction(async (tx) => {
    const created = await tx.insert(workoutLogs).values({
      userId,
      workoutPlanId: plan.id,
      startedAt,
      endedAt,
    });
    const logId = Number(created[0].insertId);

    if (input.sets.length > 0) {
      await tx.insert(workoutLogSets).values(
        input.sets.map((set) => ({
          workoutLogId: logId,
          exerciseId: set.exerciseId,
          setNumber: set.setNumber,
          reps: set.reps,
          weightKg: set.weightKg === null || set.weightKg === undefined ? null : String(set.weightKg),
        })),
      );
    }

    const [row] = await tx
      .select({ publicId: workoutLogs.publicId })
      .from(workoutLogs)
      .where(eq(workoutLogs.id, logId))
      .limit(1);
    return row!.publicId;
  });

  const [profile] = await db
    .select({ weightKg: memberProfiles.weightKg })
    .from(memberProfiles)
    .where(eq(memberProfiles.userId, userId))
    .limit(1);
  const bodyWeightKg = profile?.weightKg ? Number(profile.weightKg) : DEFAULT_BODY_WEIGHT_KG;

  const durationSeconds = Math.round((endedAt.getTime() - startedAt.getTime()) / 1000);
  const volumeKg = Math.round(input.sets.reduce((sum, set) => sum + (set.weightKg ?? 0) * set.reps, 0));

  return {
    logId: logPublicId,
    workoutName: plan.name,
    durationSeconds,
    caloriesBurned: Math.round(MET_WEIGHT_TRAINING * bodyWeightKg * (durationSeconds / 3600)),
    volumeKg,
    setsDone: input.sets.length,
  };
}

/** Stores the 1-5 "How did it feel?" rating on one of the member's own workouts. */
export async function rateWorkout(publicId: string, logPublicId: string, rating: number): Promise<void> {
  const userId = await requireUserId(publicId);
  const [log] = await db
    .select({ id: workoutLogs.id })
    .from(workoutLogs)
    .where(and(eq(workoutLogs.publicId, logPublicId), eq(workoutLogs.userId, userId)))
    .limit(1);
  if (!log) throw notFound('Workout not found');
  await db.update(workoutLogs).set({ rating }).where(eq(workoutLogs.id, log.id));
}
