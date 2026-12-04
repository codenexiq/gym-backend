import { defineConfig } from 'drizzle-kit';

try {
  process.loadEnvFile('.env');
} catch {
  // No .env file: rely on variables already set in the environment.
}

const host = process.env.DB_HOST ?? '127.0.0.1';
const port = process.env.DB_PORT ?? '3306';
const user = encodeURIComponent(process.env.DB_USER ?? 'root');
const password = process.env.DB_PASSWORD ? `:${encodeURIComponent(process.env.DB_PASSWORD)}` : '';
const database = process.env.DB_NAME ?? 'gym_fitness_app';

export default defineConfig({
  dialect: 'mysql',
  schema: './src/db/schema/index.ts',
  out: './src/db/migrations',
  // URL form also works with an empty password (XAMPP's default root user).
  dbCredentials: {
    url: `mysql://${user}${password}@${host}:${port}/${database}`,
  },
  strict: true,
  verbose: true,
});
