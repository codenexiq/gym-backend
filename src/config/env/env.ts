import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  // Number of reverse proxies in front of the app (shared hosting usually has 1).
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  // Comma-separated list of allowed web origins. Native mobile apps do not need this.
  CORS_ORIGINS: z
    .string()
    .default('')
    .transform((value) =>
      value
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),
    ),

  DB_HOST: z.string().min(1),
  DB_PORT: z.coerce.number().int().positive().default(3306),
  DB_USER: z.string().min(1),
  DB_PASSWORD: z.string(),
  DB_NAME: z.string().min(1),
  // Shared hosting limits concurrent MySQL connections, so keep the pool small.
  DB_CONNECTION_LIMIT: z.coerce.number().int().positive().default(5),
  DB_SSL: z.stringbool().default(false),

  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),

  // Apply pending database migrations when the server starts (set true on the live server, so
  // every deploy brings the tables up to date).
  RUN_MIGRATIONS: z.stringbool().default(false),
  // Add/refresh the gym-wide exercises, workouts and first articles on start (never member data).
  SEED_CATALOG: z.stringbool().default(false),
  // TEMPORARY, for testing while the server cannot send email: new accounts start verified.
  // Turn off once email delivery is set up.
  AUTO_VERIFY_EMAIL: z.stringbool().default(false),

  // Failed sign-in / code attempts allowed per IP per 15 minutes (tests raise it).
  AUTH_RATE_LIMIT: z.coerce.number().int().positive().default(10),
  // Codes that may be requested per IP per 15 minutes (sign-up and password reset).
  OTP_SEND_RATE_LIMIT: z.coerce.number().int().positive().default(5),
  // Wrong codes allowed per IP per 15 minutes, across all accounts.
  OTP_VERIFY_RATE_LIMIT: z.coerce.number().int().positive().default(10),

  // Outgoing email (verification and password-reset codes). Leave SMTP_HOST empty to disable
  // sending; development then returns the code in the API response instead.
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().positive().default(465),
  // true for port 465 (TLS from the start), false for 587 (STARTTLS).
  SMTP_SECURE: z.stringbool().default(true),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  // Sender shown to members, e.g. "Pulse <info@pdfgold.com>". Defaults to SMTP_USER.
  MAIL_FROM: z.string().optional(),

  // Overrides the log level (default: info in production, debug elsewhere). Tests use "silent".
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).optional(),
  // Where uploaded files (profile photos) are stored. On hosting, point this outside the app
  // folder so a redeploy never deletes them. Default: ./uploads in the app folder.
  UPLOADS_DIR: z.string().optional(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:');
  console.error(z.prettifyError(parsed.error));
  process.exit(1);
}

export const env = parsed.data;
export const isProduction = env.NODE_ENV === 'production';
