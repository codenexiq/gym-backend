import {
  date,
  datetime,
  index,
  mysqlEnum,
  mysqlTable,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/mysql-core';
import { createdAt, deletedAt, primaryId, publicId, updatedAt } from '../shared/index.js';

export const userRoles = ['member', 'trainer', 'admin'] as const;
export const userStatuses = ['active', 'suspended', 'deleted'] as const;
export const genders = ['male', 'female', 'other', 'prefer_not_to_say'] as const;

export const users = mysqlTable(
  'users',
  {
    id: primaryId(),
    publicId: publicId(),
    // utf8mb4_general_ci is case-insensitive, so the unique index also blocks "A@x.com" vs "a@x.com".
    email: varchar('email', { length: 255 }).notNull(),
    passwordHash: varchar('password_hash', { length: 255 }).notNull(),
    fullName: varchar('full_name', { length: 150 }).notNull(),
    phone: varchar('phone', { length: 20 }),
    dateOfBirth: date('date_of_birth', { mode: 'string' }),
    gender: mysqlEnum('gender', genders),
    avatarUrl: varchar('avatar_url', { length: 500 }),
    role: mysqlEnum('role', userRoles).notNull().default('member'),
    status: mysqlEnum('status', userStatuses).notNull().default('active'),
    emailVerifiedAt: datetime('email_verified_at', { mode: 'date' }),
    lastLoginAt: datetime('last_login_at', { mode: 'date' }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    deletedAt: deletedAt(),
  },
  (t) => [
    uniqueIndex('uq_users_email').on(t.email),
    uniqueIndex('uq_users_public_id').on(t.publicId),
    index('idx_users_phone').on(t.phone),
    index('idx_users_role_status').on(t.role, t.status),
    index('idx_users_created_at').on(t.createdAt),
  ],
);
