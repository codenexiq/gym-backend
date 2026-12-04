import { sql } from 'drizzle-orm';
import {
  check,
  datetime,
  decimal,
  foreignKey,
  int,
  mysqlEnum,
  mysqlTable,
  smallint,
  text,
  tinyint,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/mysql-core';
import { createdAt, fitnessLevels, foreignId, primaryId, updatedAt } from '../shared/index.js';
import { users } from '../users/index.js';

// Matches the onboarding "main goal" screen.
export const fitnessGoals = [
  'lose_weight',
  'build_muscle',
  'improve_endurance',
  'stay_flexible',
  'other',
] as const;

// Matches the onboarding "activity level" control.
export const activityLevels = ['beginner', 'active', 'athlete'] as const;

// One-to-one with users: fitness details for gym members.
export const memberProfiles = mysqlTable(
  'member_profiles',
  {
    id: primaryId(),
    userId: foreignId('user_id').notNull(),
    heightCm: decimal('height_cm', { precision: 5, scale: 2 }),
    weightKg: decimal('weight_kg', { precision: 5, scale: 2 }),
    fitnessGoal: mysqlEnum('fitness_goal', fitnessGoals),
    fitnessLevel: mysqlEnum('fitness_level', fitnessLevels),
    activityLevel: mysqlEnum('activity_level', activityLevels),
    // Marks completion of the onboarding flow (goal + body profile steps).
    onboardingCompletedAt: datetime('onboarding_completed_at', { mode: 'date' }),
    // Targets shown on the dashboard rings and the weekly progress card.
    dailyStepGoal: int('daily_step_goal', { unsigned: true }).notNull().default(10000),
    dailyCalorieGoal: int('daily_calorie_goal', { unsigned: true }).notNull().default(2200),
    weeklyWorkoutGoal: tinyint('weekly_workout_goal', { unsigned: true }).notNull().default(6),
    // Eating and drinking targets (Calories and Hydration screens).
    dailyIntakeGoal: int('daily_intake_goal', { unsigned: true }).notNull().default(2600),
    proteinGoalG: smallint('protein_goal_g', { unsigned: true }).notNull().default(150),
    carbsGoalG: smallint('carbs_goal_g', { unsigned: true }).notNull().default(260),
    fatGoalG: smallint('fat_goal_g', { unsigned: true }).notNull().default(70),
    dailyWaterGoalMl: int('daily_water_goal_ml', { unsigned: true }).notNull().default(2500),
    emergencyContactName: varchar('emergency_contact_name', { length: 150 }),
    emergencyContactPhone: varchar('emergency_contact_phone', { length: 20 }),
    medicalNotes: text('medical_notes'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    foreignKey({ name: 'fk_member_profiles_user_id', columns: [t.userId], foreignColumns: [users.id] })
      .onDelete('cascade')
      .onUpdate('cascade'),
    uniqueIndex('uq_member_profiles_user_id').on(t.userId),
    check('chk_member_profiles_height', sql`${t.heightCm} IS NULL OR ${t.heightCm} > 0`),
    check('chk_member_profiles_weight', sql`${t.weightKg} IS NULL OR ${t.weightKg} > 0`),
  ],
);
