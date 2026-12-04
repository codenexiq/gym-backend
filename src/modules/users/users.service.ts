import { eq } from 'drizzle-orm';
import { db } from '../../db/client/index.js';
import { memberProfiles, users } from '../../db/schema/index.js';
import { badRequest, unauthorized } from '../../lib/http-error/index.js';
import { deleteUpload, detectImageType, saveImage } from '../../lib/uploads/index.js';
import type { UpdateProfileInput } from './users.schemas.js';

export type MeResponse = {
  id: string;
  email: string;
  fullName: string;
  /** Path of the profile photo on this server (e.g. /uploads/avatars/…), or null. */
  avatarUrl: string | null;
  role: string;
  emailVerified: boolean;
  onboardingCompleted: boolean;
  profile: {
    gender: string | null;
    age: number | null;
    goal: string | null;
    activityLevel: string | null;
    weightKg: number | null;
    heightCm: number | null;
  };
};

// Age is collected as a whole number; we store an approximate birth year (Jan 1).
function ageToDateOfBirth(age: number): string {
  const year = new Date().getUTCFullYear() - age;
  return `${year}-01-01`;
}

function dateOfBirthToAge(dob: string | null): number | null {
  if (!dob) return null;
  const birthYear = Number(dob.slice(0, 4));
  if (!Number.isFinite(birthYear)) return null;
  return new Date().getUTCFullYear() - birthYear;
}

const toNumber = (value: string | null): number | null => (value === null ? null : Number(value));

export async function getMe(publicId: string): Promise<MeResponse> {
  const [user] = await db.select().from(users).where(eq(users.publicId, publicId)).limit(1);
  if (!user) throw unauthorized('Account not found');

  const [profile] = await db
    .select()
    .from(memberProfiles)
    .where(eq(memberProfiles.userId, user.id))
    .limit(1);

  return {
    id: user.publicId,
    email: user.email,
    fullName: user.fullName,
    avatarUrl: user.avatarUrl ?? null,
    role: user.role,
    emailVerified: user.emailVerifiedAt !== null,
    onboardingCompleted: profile?.onboardingCompletedAt != null,
    profile: {
      gender: user.gender ?? null,
      age: dateOfBirthToAge(user.dateOfBirth),
      goal: profile?.fitnessGoal ?? null,
      activityLevel: profile?.activityLevel ?? null,
      weightKg: toNumber(profile?.weightKg ?? null),
      heightCm: toNumber(profile?.heightCm ?? null),
    },
  };
}

export async function updateProfile(publicId: string, input: UpdateProfileInput): Promise<MeResponse> {
  const [user] = await db.select().from(users).where(eq(users.publicId, publicId)).limit(1);
  if (!user) throw unauthorized('Account not found');

  // Fields that live on the users table.
  const userUpdate: Partial<typeof users.$inferInsert> = {};
  if (input.fullName !== undefined) userUpdate.fullName = input.fullName;
  if (input.gender !== undefined) userUpdate.gender = input.gender;
  if (input.age !== undefined) userUpdate.dateOfBirth = ageToDateOfBirth(input.age);
  if (Object.keys(userUpdate).length > 0) {
    await db.update(users).set(userUpdate).where(eq(users.id, user.id));
  }

  // Fields that live on the member_profiles table.
  const profileFields: Partial<typeof memberProfiles.$inferInsert> = {};
  if (input.goal !== undefined) profileFields.fitnessGoal = input.goal;
  if (input.activityLevel !== undefined) profileFields.activityLevel = input.activityLevel;
  if (input.weightKg !== undefined) profileFields.weightKg = String(input.weightKg);
  if (input.heightCm !== undefined) profileFields.heightCm = String(input.heightCm);
  if (input.completeOnboarding) profileFields.onboardingCompletedAt = new Date();

  if (Object.keys(profileFields).length > 0) {
    await db
      .insert(memberProfiles)
      .values({ userId: user.id, ...profileFields })
      .onDuplicateKeyUpdate({ set: profileFields });
  }

  return getMe(publicId);
}

const MAX_AVATAR_BYTES = 3 * 1024 * 1024;

/** Stores a new profile photo (sent as base64) and removes the previous one. */
export async function setAvatar(publicId: string, imageBase64: string): Promise<MeResponse> {
  const [user] = await db.select().from(users).where(eq(users.publicId, publicId)).limit(1);
  if (!user) throw unauthorized('Account not found');

  const data = Buffer.from(imageBase64, 'base64');
  if (data.length === 0) throw badRequest('The image is empty');
  if (data.length > MAX_AVATAR_BYTES) throw badRequest('The image is too large (3 MB max)');
  const type = detectImageType(data);
  if (!type) throw badRequest('Use a JPEG, PNG or WebP image');

  const url = await saveImage('avatars', user.publicId, data, type);
  await db.update(users).set({ avatarUrl: url }).where(eq(users.id, user.id));
  await deleteUpload(user.avatarUrl);
  return getMe(publicId);
}

/** Removes the profile photo, so the app shows initials again. */
export async function removeAvatar(publicId: string): Promise<MeResponse> {
  const [user] = await db.select().from(users).where(eq(users.publicId, publicId)).limit(1);
  if (!user) throw unauthorized('Account not found');
  await db.update(users).set({ avatarUrl: null }).where(eq(users.id, user.id));
  await deleteUpload(user.avatarUrl);
  return getMe(publicId);
}
