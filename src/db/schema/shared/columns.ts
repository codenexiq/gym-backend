import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import { bigint, char, datetime } from 'drizzle-orm/mysql-core';

/*
 * Naming conventions used by every table:
 *   primary key      id (BIGINT UNSIGNED AUTO_INCREMENT)
 *   foreign key      fk_<table>_<column>
 *   index            idx_<table>_<columns>
 *   unique index     uq_<table>_<columns>
 *   check            chk_<table>_<rule>
 *
 * All dates are DATETIME stored in UTC (the pool sets time_zone = '+00:00').
 * DATETIME avoids the 2038 limit and MariaDB's implicit TIMESTAMP defaults.
 */

/** Auto-increment primary key. */
export const primaryId = () =>
  bigint('id', { mode: 'number', unsigned: true }).autoincrement().primaryKey();

/** Column that points at another table's primary key (same type as primaryId). */
export const foreignId = (name: string) => bigint(name, { mode: 'number', unsigned: true });

/** Random UUID exposed in the API instead of the numeric id, so ids cannot be guessed. */
export const publicId = () =>
  char('public_id', { length: 36 })
    .notNull()
    .$defaultFn(() => randomUUID());

export const createdAt = () =>
  datetime('created_at', { mode: 'date' }).notNull().default(sql`CURRENT_TIMESTAMP`);

/** Set by the database on insert and refreshed by the database on every update
 *  (also for edits made outside the app, e.g. in phpMyAdmin). */
export const updatedAt = () =>
  datetime('updated_at', { mode: 'date' })
    .notNull()
    .default(sql`CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`);

/** Soft delete marker: rows are hidden instead of removed, keeping history intact. */
export const deletedAt = () => datetime('deleted_at', { mode: 'date' });
