/*
 * Loaded before every test file. Gives the config the values it requires, so unit tests run
 * without a .env file. Anything already set (CI's real test database) wins.
 */
const defaults: Record<string, string> = {
  NODE_ENV: 'test',
  DB_HOST: '127.0.0.1',
  DB_PORT: '3306',
  DB_USER: 'test',
  DB_PASSWORD: 'test',
  DB_NAME: 'gym_test',
  JWT_SECRET: 'test-secret-that-is-at-least-thirty-two-characters-long',
  LOG_LEVEL: 'silent',
  // The tests make many wrong attempts on purpose to check the per-code lock-out.
  AUTH_RATE_LIMIT: '1000',
  OTP_SEND_RATE_LIMIT: '1000',
  OTP_VERIFY_RATE_LIMIT: '1000',
};

for (const [key, value] of Object.entries(defaults)) {
  process.env[key] ??= value;
}
