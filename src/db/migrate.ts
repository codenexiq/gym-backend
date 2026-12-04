import path from 'node:path';
import { migrate } from 'drizzle-orm/mysql2/migrator';
import { db } from './client/index.js';

/**
 * Applies the SQL migrations in src/db/migrations that the database has not run yet.
 * Drizzle records each one in its own table, so running this on every start is safe.
 */
export async function runMigrations(): Promise<void> {
  await migrate(db, { migrationsFolder: path.resolve(process.cwd(), 'src/db/migrations') });
}
