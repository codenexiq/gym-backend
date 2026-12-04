import { sql } from 'drizzle-orm';
import { app } from './app/index.js';
import { env } from './config/env/index.js';
import { db, pool } from './db/client/index.js';
import { runMigrations } from './db/migrate.js';
import { seedCatalog } from './db/seeds/catalog.js';
import { logger } from './lib/logger/index.js';
import { mailEnabled, verifyMailer } from './lib/mailer/index.js';

// No top-level await in this file: Hostinger (LiteSpeed) loads the entry file with require(),
// which Node cannot do for a module that awaits at the top level. Startup work lives in start().
async function start() {
  // Which database server the API talks to (useful after hosting changes). Not fatal on failure:
  // the migration step below reports connection problems.
  try {
    const [rows] = await db.execute(sql`SELECT VERSION() AS version`);
    logger.info(`Database server ${(rows as unknown as { version: string }[])[0]?.version ?? 'unknown'}`);
  } catch {
    // Reported by the migrations or the first request instead.
  }

  if (env.RUN_MIGRATIONS) {
    try {
      await runMigrations();
      logger.info('Database migrations are up to date');
    } catch (error) {
      // Starting with an out-of-date database would only fail later in confusing ways.
      logger.error({ err: error }, 'Database migrations failed; not starting');
      process.exit(1);
    }
  }

  if (env.SEED_CATALOG) {
    try {
      await seedCatalog();
      logger.info('Workout catalog is up to date');
    } catch (error) {
      // The API still works without a fresh catalog, so keep serving and report it.
      logger.error({ err: error }, 'Catalog seed failed');
    }
  }

  // Checked in the background: a wrong mail password is logged, but does not stop the API.
  if (mailEnabled) {
    verifyMailer()
      .then(() => logger.info('Email sending is ready'))
      .catch((error: unknown) => logger.error({ err: error }, 'Email login failed; codes cannot be sent'));
  } else {
    logger.warn('Email sending is off (SMTP_HOST not set)');
  }

  const server = app.listen(env.PORT, () => {
    logger.info(`API listening on port ${env.PORT} (${env.NODE_ENV})`);
  });

  const shutdown = (signal: string) => {
    logger.info(`${signal} received, shutting down`);
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

void start();
